"""
Tests for notes generation pipeline:
- Unit tests: DOCX extraction
- Mock AI tests: notes/summary generation  
- Integration test: upload DOCX → generate notes → retrieve via API
"""
import io
import json
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session

from models.content import (
    CourseMaterial,
    MaterialType,
    ProcessingStatus,
    StudyNote,
    Summary,
)
from models.course import Course
from models.enrollment import Enrollment
from models.user import User


# ── Helpers ───────────────────────────────────────────────────────────────────

def _register_and_auth(client: TestClient, db_session: Session) -> User:
    response = client.post(
        "/api/auth/register",
        json={
            "email": "notes_student@uni.edu.au",
            "password": "securepassword",
            "name": "Notes Student",
            "university": "RMIT",
        },
    )
    client.cookies.set("access_token", response.cookies["access_token"])
    return db_session.query(User).first()


def _create_course(db_session: Session, owner_id: int) -> Course:
    course = Course(
        name="Notes Test Course",
        code="NOTES101",
        university="RMIT",
        semester="2026-T1",
        owner_id=owner_id,
    )
    db_session.add(course)
    db_session.commit()
    db_session.refresh(course)
    return course


def _create_material(
    db_session: Session,
    course_id: int,
    title: str = "lecture.pdf",
    status: ProcessingStatus = ProcessingStatus.COMPLETED,
    material_type: MaterialType = MaterialType.PDF,
    extracted_text: str = None,
) -> CourseMaterial:
    material = CourseMaterial(
        course_id=course_id,
        title=title,
        type=material_type,
        file_url=f"https://spaces.example.com/materials/{course_id}/{title}",
        processing_status=status,
        extracted_text=extracted_text or "Sample lecture content about neural networks.",
    )
    db_session.add(material)
    db_session.commit()
    db_session.refresh(material)
    return material


def _make_docx_bytes(text: str = "Hello from DOCX") -> bytes:
    """Create a minimal in-memory DOCX file."""
    from docx import Document
    doc = Document()
    doc.add_paragraph(text)
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


# ── Unit tests: DOCX extraction ───────────────────────────────────────────────

class TestDocxExtraction:

    def test_extract_simple_text(self):
        """DOCX with one paragraph returns that paragraph's text."""
        from docx import Document
        text = "Neural networks learn by adjusting weights."
        doc = Document()
        doc.add_paragraph(text)
        buf = io.BytesIO()
        doc.save(buf)

        from docx import Document as D
        doc2 = D(io.BytesIO(buf.getvalue()))
        extracted = "\n".join(p.text for p in doc2.paragraphs if p.text.strip())
        assert text in extracted

    def test_extract_multiple_paragraphs(self):
        """All paragraphs are joined and present in output."""
        from docx import Document
        doc = Document()
        paragraphs = [
            "Introduction to backpropagation.",
            "Gradient descent minimises the loss function.",
            "Learning rate controls step size.",
        ]
        for p in paragraphs:
            doc.add_paragraph(p)
        buf = io.BytesIO()
        doc.save(buf)

        from docx import Document as D
        doc2 = D(io.BytesIO(buf.getvalue()))
        extracted = "\n".join(p.text for p in doc2.paragraphs if p.text.strip())
        for p in paragraphs:
            assert p in extracted

    def test_extract_empty_docx(self):
        """Empty DOCX returns empty string."""
        from docx import Document
        doc = Document()
        buf = io.BytesIO()
        doc.save(buf)

        from docx import Document as D
        doc2 = D(io.BytesIO(buf.getvalue()))
        extracted = "\n".join(p.text for p in doc2.paragraphs if p.text.strip())
        assert extracted == ""

    def test_extract_preserves_headings(self):
        """Headings are included in extracted text."""
        from docx import Document
        doc = Document()
        doc.add_heading("Chapter 1: Neural Networks", level=1)
        doc.add_paragraph("Content under chapter 1.")
        buf = io.BytesIO()
        doc.save(buf)

        from docx import Document as D
        doc2 = D(io.BytesIO(buf.getvalue()))
        extracted = "\n".join(p.text for p in doc2.paragraphs if p.text.strip())
        assert "Neural Networks" in extracted
        assert "Content under chapter 1." in extracted

    def test_feedback_service_extracts_docx(self):
        """feedback_service.extract_text_from_file handles .docx extension."""
        from services.feedback_service import extract_text_from_file
        text = "Backpropagation is used to train neural networks."
        docx_bytes = _make_docx_bytes(text)
        result = extract_text_from_file(docx_bytes, "assignment.docx")
        assert text in result

    def test_feedback_service_extracts_txt(self):
        """extract_text_from_file handles plain .txt files."""
        from services.feedback_service import extract_text_from_file
        text = "Plain text assignment content."
        result = extract_text_from_file(text.encode(), "assignment.txt")
        assert text in result

    def test_feedback_service_rejects_unknown_extension(self):
        """Unsupported file types raise HTTPException 400."""
        from fastapi import HTTPException
        from services.feedback_service import extract_text_from_file
        with pytest.raises(HTTPException) as exc_info:
            extract_text_from_file(b"data", "file.xyz")
        assert exc_info.value.status_code == 400


# ── Unit tests: chunker ───────────────────────────────────────────────────────

class TestChunker:

    def test_chunker_splits_pdf_by_page_markers(self):
        """chunk_text splits PDF text on [Page N] markers."""
        from services.content_pipeline.chunker import chunk_text
        text = "[Page 1]\nIntro to machine learning.\n[Page 2]\nSupervised learning methods."
        chunks = chunk_text(text, MaterialType.PDF)
        assert len(chunks) >= 1

    def test_chunker_splits_slides_by_slide_markers(self):
        """chunk_text splits PPTX on [Slide N] markers."""
        from services.content_pipeline.chunker import chunk_text
        text = "[Slide 1]\nIntro slide content.\n[Slide 2]\nDeep learning overview."
        chunks = chunk_text(text, MaterialType.SLIDES)
        assert len(chunks) == 2
        assert chunks[0].source_slide_numbers == [1]
        assert chunks[1].source_slide_numbers == [2]

    def test_chunker_returns_empty_for_blank_text(self):
        """Empty text produces no chunks."""
        from services.content_pipeline.chunker import chunk_text
        chunks = chunk_text("", MaterialType.PDF)
        assert chunks == []

    def test_chunker_content_contains_source_text(self):
        """Chunk content contains the original text."""
        from services.content_pipeline.chunker import chunk_text
        text = "[Slide 1]\nNeural networks are universal function approximators."
        chunks = chunk_text(text, MaterialType.SLIDES)
        assert any("neural networks" in c.content.lower() for c in chunks)


# ── Mock AI tests: summary generation ────────────────────────────────────────

class TestSummaryGenerationMockAI:

    def test_generate_summary_stores_in_db(
        self, client: TestClient, db_session: Session
    ):
        """generate_summary saves a Summary record to the DB."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_material(
            db_session, course.id,
            extracted_text="Neural networks are computational models."
        )

        mock_result = MagicMock()
        mock_result.summary = "Neural networks mimic brain structure."
        mock_result.key_concepts = ["neural network", "weights", "activation"]
        mock_result.difficulty = "medium"

        with patch("services.ai.base_ai_service.call_ai", return_value=mock_result):
            from services.content_service import ContentService
            svc = ContentService(db_session)
            result = svc.generate_summary(material.id)

        assert result is not None
        saved = db_session.query(Summary).filter_by(material_id=material.id).first()
        assert saved is not None
        assert "neural" in saved.content.lower()

    def test_generate_summary_saves_key_concepts_as_json(
        self, client: TestClient, db_session: Session
    ):
        """Key concepts are serialised as JSON in Summary.key_concepts."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_material(db_session, course.id)

        mock_result = MagicMock()
        mock_result.summary = "A lecture summary."
        mock_result.key_concepts = ["concept A", "concept B", "concept C"]
        mock_result.difficulty = "easy"

        with patch("services.ai.base_ai_service.call_ai", return_value=mock_result):
            from services.content_service import ContentService
            ContentService(db_session).generate_summary(material.id)

        saved = db_session.query(Summary).filter_by(material_id=material.id).first()
        assert saved.key_concepts is not None
        concepts = json.loads(saved.key_concepts)
        assert "concept A" in concepts

    def test_generate_summary_idempotent(
        self, client: TestClient, db_session: Session
    ):
        """Calling generate_summary when summary exists skips AI and returns cached."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_material(db_session, course.id)

        existing = Summary(
            material_id=material.id,
            content="Existing cached summary.",
            key_concepts=json.dumps(["existing concept"]),
        )
        db_session.add(existing)
        db_session.commit()

        with patch("services.ai.base_ai_service.call_ai") as mock_ai:
            from services.content_service import ContentService
            ContentService(db_session).generate_summary(material.id)
            mock_ai.assert_not_called()

    def test_generate_summary_fails_without_extracted_text(
        self, client: TestClient, db_session: Session
    ):
        """generate_summary raises 400 if material has no extracted text."""
        from fastapi import HTTPException
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_material(
            db_session, course.id,
            status=ProcessingStatus.PENDING,
            extracted_text=None,
        )
        # Override extracted_text to None
        material.extracted_text = None
        db_session.commit()

        with pytest.raises(HTTPException) as exc_info:
            from services.content_service import ContentService
            ContentService(db_session).generate_summary(material.id)
        assert exc_info.value.status_code == 400


# ── Integration tests: upload DOCX → notes → retrieve ────────────────────────

class TestNotesIntegration:

    def test_get_summary_404_before_generation(
        self, client: TestClient, db_session: Session
    ):
        """GET /summary returns 404 before a summary is generated."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_material(db_session, course.id)

        response = client.get(f"/api/content/{material.id}/summary")
        assert response.status_code == 404

    def test_get_summary_200_after_generation(
        self, client: TestClient, db_session: Session
    ):
        """GET /summary returns 200 with content and key_concepts after generation."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_material(db_session, course.id)

        summary = Summary(
            material_id=material.id,
            content="Backpropagation trains neural networks via gradient descent.",
            key_concepts=json.dumps(["backpropagation", "gradient descent", "weights"]),
        )
        db_session.add(summary)
        db_session.commit()

        response = client.get(f"/api/content/{material.id}/summary")
        assert response.status_code == 200
        data = response.json()
        assert "backpropagation" in data["content"].lower()
        assert isinstance(data["key_concepts"], list)
        assert "backpropagation" in data["key_concepts"]

    def test_summary_response_shape(
        self, client: TestClient, db_session: Session
    ):
        """Summary response has material_id, content, key_concepts fields."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_material(db_session, course.id)

        summary = Summary(
            material_id=material.id,
            content="Test summary content.",
            key_concepts=json.dumps(["topic 1", "topic 2"]),
        )
        db_session.add(summary)
        db_session.commit()

        response = client.get(f"/api/content/{material.id}/summary")
        assert response.status_code == 200
        data = response.json()
        assert "material_id" in data
        assert "content" in data
        assert "key_concepts" in data
        assert data["material_id"] == material.id

    def test_upload_pdf_creates_material_record(
        self, client: TestClient, db_session: Session
    ):
        """Uploading a PDF creates a CourseMaterial with pending status."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        pdf_bytes = b"%PDF-1.4 fake pdf content"

        with patch("workers.processing_worker.enqueue_processing"), \
             patch("services.storage_service.StorageService.upload_file",
                   return_value="https://spaces.example.com/materials/1/lecture.pdf"):
            response = client.post(
                "/api/content/upload",
                data={"course_id": str(course.id), "title": "lecture.pdf"},
                files={
                    "file": (
                        "lecture.pdf",
                        pdf_bytes,
                        "application/pdf",
                    )
                },
            )

        assert response.status_code == 201
        data = response.json()
        assert data["title"] == "lecture.pdf"
        assert data["processing_status"] in ("pending", "processing")

    def test_full_pipeline_mock_ai(
        self, client: TestClient, db_session: Session
    ):
        """Full pipeline: material with extracted text → mock AI → summary retrievable."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_material(
            db_session,
            course.id,
            extracted_text=(
                "Backpropagation computes gradients using the chain rule. "
                "Each layer's gradients are computed in reverse order."
            ),
        )

        mock_result = MagicMock()
        mock_result.summary = "Backpropagation computes gradients using the chain rule."
        mock_result.key_concepts = ["backpropagation", "chain rule", "gradient"]
        mock_result.difficulty = "medium"

        with patch("services.ai.base_ai_service.call_ai", return_value=mock_result):
            from services.content_service import ContentService
            ContentService(db_session).generate_summary(material.id)

        response = client.get(f"/api/content/{material.id}/summary")
        assert response.status_code == 200
        data = response.json()
        assert "backpropagation" in data["content"].lower()
        assert "backpropagation" in data["key_concepts"]


# ── Notes editing endpoints (PATCH/reset/all) ─────────────────────────────────


def _register_user(
    client: TestClient,
    db_session: Session,
    *,
    email: str = "owner@uni.edu.au",
    name: str = "Owner User",
) -> User:
    response = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "password": "securepassword",
            "name": name,
            "university": "RMIT",
        },
    )
    assert response.status_code in (200, 201), response.text
    token = response.cookies["access_token"]
    client.cookies.set("access_token", token)
    return db_session.query(User).filter(User.email == email).first()


def _seed_summary(
    db_session: Session,
    material_id: int,
    *,
    sections: list[dict] | None = None,
    key_concepts: list[str] | None = None,
    user_content: str | None = None,
) -> StudyNote:
    # The notes-editing endpoints (Module 3) operate on StudyNote, the editable
    # study-notes row — kept separate from Summary (the Module 1 exec summary).
    sections = sections or [
        {
            "heading": "Intro",
            "summary": "An introduction to the topic.",
            "key_terms": ["term-a", "term-b"],
        }
    ]
    concepts = key_concepts or ["concept-a", "concept-b"]
    note = StudyNote(
        material_id=material_id,
        content=json.dumps(sections),
        key_concepts=json.dumps(concepts),
        user_content=user_content,
    )
    db_session.add(note)
    db_session.commit()
    db_session.refresh(note)
    return note


class TestNotesEditingEndpoints:

    def test_patch_notes_persists_user_content(
        self, client: TestClient, db_session: Session
    ):
        """PATCH /api/notes/{material_id} stores user_content on the Summary row."""
        user = _register_user(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_material(db_session, course.id)
        _seed_summary(db_session, material.id)

        edited_html = "<h2>My edits</h2><p>Hand-written notes.</p>"
        response = client.patch(
            f"/api/notes/{material.id}",
            json={"user_content": edited_html},
        )

        assert response.status_code == 200, response.text
        data = response.json()
        assert data["user_content"] == edited_html
        assert data["material_id"] == material.id

        db_session.expire_all()
        saved = db_session.query(StudyNote).filter_by(material_id=material.id).first()
        assert saved.user_content == edited_html

    def test_patch_notes_returns_404_when_no_summary(
        self, client: TestClient, db_session: Session
    ):
        """PATCH returns 404 if the material has no Summary yet."""
        user = _register_user(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_material(db_session, course.id)

        response = client.patch(
            f"/api/notes/{material.id}",
            json={"user_content": "<p>edits</p>"},
        )
        assert response.status_code == 404

    def test_reset_notes_clears_user_content(
        self, client: TestClient, db_session: Session
    ):
        """POST /api/notes/{material_id}/reset nulls out user_content."""
        user = _register_user(client, db_session)
        course = _create_course(db_session, user.id)
        material = _create_material(db_session, course.id)
        _seed_summary(
            db_session,
            material.id,
            user_content="<p>previous edits</p>",
        )

        response = client.post(f"/api/notes/{material.id}/reset")
        assert response.status_code == 200, response.text
        data = response.json()
        assert data["user_content"] is None

        db_session.expire_all()
        saved = db_session.query(StudyNote).filter_by(material_id=material.id).first()
        assert saved.user_content is None

    def test_patch_notes_forbidden_for_other_user(
        self, client: TestClient, db_session: Session
    ):
        """A user editing a material they don't own (and aren't enrolled in) gets 403."""
        owner = _register_user(
            client, db_session, email="owner@uni.edu.au", name="Owner"
        )
        course = _create_course(db_session, owner.id)
        material = _create_material(db_session, course.id)
        _seed_summary(db_session, material.id)

        # Switch to a different user
        client.cookies.clear()
        _register_user(
            client, db_session, email="intruder@uni.edu.au", name="Intruder"
        )

        response = client.patch(
            f"/api/notes/{material.id}",
            json={"user_content": "<p>tampered</p>"},
        )
        assert response.status_code == 403

    def test_get_all_notes_returns_owned_and_enrolled(
        self, client: TestClient, db_session: Session
    ):
        """GET /api/notes/all surfaces notes across owned and enrolled courses."""
        user = _register_user(client, db_session)

        owned = _create_course(db_session, user.id)
        owned_material = _create_material(
            db_session, owned.id, title="owned.pdf"
        )
        _seed_summary(db_session, owned_material.id)

        # A course owned by someone else, but the user is enrolled in it.
        other_user = User(
            email="prof@uni.edu.au",
            password_hash="x",
            name="Prof",
            university="RMIT",
        )
        db_session.add(other_user)
        db_session.commit()
        db_session.refresh(other_user)

        enrolled_course = Course(
            name="Enrolled Course",
            code="ENR101",
            university="RMIT",
            semester="2026-T1",
            owner_id=other_user.id,
        )
        db_session.add(enrolled_course)
        db_session.commit()
        db_session.refresh(enrolled_course)

        enrolled_material = _create_material(
            db_session, enrolled_course.id, title="enrolled.pdf"
        )
        _seed_summary(db_session, enrolled_material.id)

        db_session.add(
            Enrollment(user_id=user.id, course_id=enrolled_course.id)
        )
        db_session.commit()

        response = client.get("/api/notes/all")
        assert response.status_code == 200, response.text
        items = response.json()
        material_ids = {it["material_id"] for it in items}
        assert owned_material.id in material_ids
        assert enrolled_material.id in material_ids

    def test_get_all_notes_excludes_other_users(
        self, client: TestClient, db_session: Session
    ):
        """GET /api/notes/all hides notes from courses the user can't access."""
        owner = _register_user(
            client, db_session, email="owner@uni.edu.au", name="Owner"
        )
        course = _create_course(db_session, owner.id)
        material = _create_material(db_session, course.id, title="hidden.pdf")
        _seed_summary(db_session, material.id)

        # Switch to a fresh, unrelated user.
        client.cookies.clear()
        _register_user(
            client, db_session, email="stranger@uni.edu.au", name="Stranger"
        )

        response = client.get("/api/notes/all")
        assert response.status_code == 200, response.text
        items = response.json()
        assert all(it["material_id"] != material.id for it in items)

    def test_get_all_route_does_not_collide_with_course(
        self, client: TestClient, db_session: Session
    ):
        """Ensure GET /all is matched before GET /course/{course_id}."""
        _register_user(client, db_session)
        response = client.get("/api/notes/all")
        # We don't care about the body — only that the route is reachable.
        assert response.status_code == 200
