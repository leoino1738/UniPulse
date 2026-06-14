"""
Tests for the feedback engine:
- Mock AI tests: all 4 criteria returned, scores 1-10, highlights present
- DOCX parsing tests
- Scoring consistency tests
- Integration tests: submit → generate → retrieve
"""
import io
import json
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session, select

from models.course import Course
from models.submission import (
    AssignmentFeedback,
    AssignmentSubmission,
    FeedbackCriteriaScore,
    FeedbackCriterion,
)
from models.user import User


# ── Helpers ───────────────────────────────────────────────────────────────────

SAMPLE_ESSAY = """
The impact of climate change on global food security represents one of the most
pressing challenges facing humanity. Rising temperatures, shifting precipitation
patterns, and increased frequency of extreme weather events are already affecting
agricultural yields worldwide. This essay argues that immediate policy intervention
is required to address these compounding threats.

Evidence from the IPCC suggests that crop yields for staple foods like wheat and
maize could decline by up to 25% by 2050 under high-emission scenarios. Furthermore,
smallholder farmers in developing nations face disproportionate impacts due to limited
adaptive capacity. The structural inequalities embedded in global food systems
exacerbate these vulnerabilities.

In conclusion, a coordinated international response combining mitigation strategies
with adaptation support for vulnerable communities is essential. Without such action,
the consequences for global food security will be severe and irreversible.
"""


def _register_and_auth(client: TestClient, db_session: Session) -> User:
    response = client.post(
        "/api/auth/register",
        json={
            "email": "feedback_student@uni.edu.au",
            "password": "securepassword",
            "name": "Feedback Student",
            "university": "RMIT",
        },
    )
    client.cookies.set("access_token", response.cookies["access_token"])
    return db_session.query(User).first()


def _create_course(db_session: Session, owner_id: int) -> Course:
    course = Course(
        name="Feedback Test Course",
        code="FEED101",
        university="RMIT",
        semester="2026-T1",
        owner_id=owner_id,
    )
    db_session.add(course)
    db_session.commit()
    db_session.refresh(course)
    return course


def _make_docx_bytes(text: str) -> bytes:
    from docx import Document
    doc = Document()
    doc.add_paragraph(text)
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def _mock_feedback_response(
    overall_score: float = 7.5,
    criteria_scores: dict = None,
) -> MagicMock:
    """Build a mock FeedbackResponse."""
    from services.ai.feedback_generator import CriterionFeedback, FeedbackResponse

    scores = criteria_scores or {
        "argument": 7.5,
        "structure": 7.0,
        "evidence": 6.5,
        "clarity": 8.0,
    }

    criteria = [
        CriterionFeedback(
            criterion=k,
            score=v,
            comments=f"Good {k} overall.",
            suggestions=f"Improve {k} by being more specific.",
        )
        for k, v in scores.items()
    ]

    return FeedbackResponse(
        overall_score=overall_score,
        overall_comments="A solid essay with clear argumentation.",
        criteria=criteria,
        strengths=["Clear thesis", "Good use of evidence", "Logical structure"],
        improvements=["Needs more sources", "Conclusion could be stronger", "Some unclear sentences"],
        next_steps=["Add 2 more peer-reviewed sources", "Rewrite conclusion paragraph", "Proofread for clarity"],
    )


# ── Unit tests: DOCX parsing ──────────────────────────────────────────────────

class TestDocxParsing:

    def test_extract_text_from_docx(self):
        """extract_text_from_file returns paragraph text from DOCX."""
        from services.feedback_service import extract_text_from_file
        text = "This is my assignment submission about climate change."
        docx_bytes = _make_docx_bytes(text)
        result = extract_text_from_file(docx_bytes, "assignment.docx")
        assert text in result

    def test_extract_text_from_docx_multiple_paragraphs(self):
        """All paragraphs are extracted and joined."""
        from services.feedback_service import extract_text_from_file
        from docx import Document

        doc = Document()
        paragraphs = ["First paragraph.", "Second paragraph.", "Third paragraph."]
        for p in paragraphs:
            doc.add_paragraph(p)
        buf = io.BytesIO()
        doc.save(buf)

        result = extract_text_from_file(buf.getvalue(), "essay.docx")
        for p in paragraphs:
            assert p in result

    def test_extract_text_from_txt(self):
        """Plain text files are decoded correctly."""
        from services.feedback_service import extract_text_from_file
        text = "Plain text essay content about neural networks."
        result = extract_text_from_file(text.encode("utf-8"), "essay.txt")
        assert text in result

    def test_extract_text_unsupported_extension_raises(self):
        """Unsupported file extension raises HTTPException 400."""
        from fastapi import HTTPException
        from services.feedback_service import extract_text_from_file
        with pytest.raises(HTTPException) as exc_info:
            extract_text_from_file(b"data", "essay.xyz")
        assert exc_info.value.status_code == 400

    def test_extract_text_from_docx_empty_paragraphs_skipped(self):
        """Empty paragraphs are skipped in extraction."""
        from services.feedback_service import extract_text_from_file
        from docx import Document

        doc = Document()
        doc.add_paragraph("Real content here.")
        doc.add_paragraph("")  # empty
        doc.add_paragraph("   ")  # whitespace only
        doc.add_paragraph("More content.")
        buf = io.BytesIO()
        doc.save(buf)

        result = extract_text_from_file(buf.getvalue(), "essay.docx")
        assert "Real content here." in result
        assert "More content." in result


# ── Mock AI tests: feedback generation ───────────────────────────────────────

class TestFeedbackGenerationMockAI:

    def test_all_four_criteria_returned(self):
        """generate_feedback returns all 4 required criteria."""
        from services.ai.feedback_generator import generate_feedback

        mock_result = _mock_feedback_response()
        with patch("services.ai.feedback_generator.call_ai", return_value=mock_result):
            result = generate_feedback(SAMPLE_ESSAY, "Climate Change Essay")

        criterion_names = {c.criterion for c in result.criteria}
        assert "argument" in criterion_names
        assert "structure" in criterion_names
        assert "evidence" in criterion_names
        assert "clarity" in criterion_names

    def test_all_scores_within_1_to_10(self):
        """All criterion scores and overall score are between 1.0 and 10.0."""
        from services.ai.feedback_generator import generate_feedback

        mock_result = _mock_feedback_response()
        with patch("services.ai.feedback_generator.call_ai", return_value=mock_result):
            result = generate_feedback(SAMPLE_ESSAY, "Climate Change Essay")

        assert 1.0 <= result.overall_score <= 10.0
        for c in result.criteria:
            assert 1.0 <= c.score <= 10.0, f"{c.criterion} score {c.score} out of range"

    def test_strengths_array_present_and_non_empty(self):
        """strengths field is a non-empty list."""
        from services.ai.feedback_generator import generate_feedback

        mock_result = _mock_feedback_response()
        with patch("services.ai.feedback_generator.call_ai", return_value=mock_result):
            result = generate_feedback(SAMPLE_ESSAY, "Climate Change Essay")

        assert isinstance(result.strengths, list)
        assert len(result.strengths) > 0

    def test_improvements_array_present_and_non_empty(self):
        """improvements field is a non-empty list."""
        from services.ai.feedback_generator import generate_feedback

        mock_result = _mock_feedback_response()
        with patch("services.ai.feedback_generator.call_ai", return_value=mock_result):
            result = generate_feedback(SAMPLE_ESSAY, "Climate Change Essay")

        assert isinstance(result.improvements, list)
        assert len(result.improvements) > 0

    def test_next_steps_array_present_and_non_empty(self):
        """next_steps field is a non-empty list."""
        from services.ai.feedback_generator import generate_feedback

        mock_result = _mock_feedback_response()
        with patch("services.ai.feedback_generator.call_ai", return_value=mock_result):
            result = generate_feedback(SAMPLE_ESSAY, "Climate Change Essay")

        assert isinstance(result.next_steps, list)
        assert len(result.next_steps) > 0

    def test_overall_comments_is_string(self):
        """overall_comments is a non-empty string."""
        from services.ai.feedback_generator import generate_feedback

        mock_result = _mock_feedback_response()
        with patch("services.ai.feedback_generator.call_ai", return_value=mock_result):
            result = generate_feedback(SAMPLE_ESSAY, "Climate Change Essay")

        assert isinstance(result.overall_comments, str)
        assert len(result.overall_comments) > 0

    def test_criteria_have_comments_and_suggestions(self):
        """Each criterion has comments and suggestions fields."""
        from services.ai.feedback_generator import generate_feedback

        mock_result = _mock_feedback_response()
        with patch("services.ai.feedback_generator.call_ai", return_value=mock_result):
            result = generate_feedback(SAMPLE_ESSAY, "Climate Change Essay")

        for c in result.criteria:
            assert isinstance(c.comments, str)
            assert len(c.comments) > 0

    def test_rubric_included_in_prompt(self):
        """Custom rubric is included in the prompt sent to AI."""
        from services.ai.feedback_generator import generate_feedback

        rubric = "Criterion 1: Analysis (40%). Criterion 2: Evidence (30%). Criterion 3: Writing (30%)."
        mock_result = _mock_feedback_response()
        captured = {}

        def capture_call(**kwargs):
            captured["user_prompt"] = kwargs.get("user_prompt", "")
            return mock_result

        with patch("services.ai.feedback_generator.call_ai", side_effect=capture_call):
            generate_feedback(SAMPLE_ESSAY, "Essay", rubric=rubric)

        assert rubric in captured.get("user_prompt", "")

    def test_no_rubric_uses_default_criteria(self):
        """Without a rubric, default criteria names appear in the prompt."""
        from services.ai.feedback_generator import generate_feedback

        mock_result = _mock_feedback_response()
        captured = {}

        def capture_call(**kwargs):
            captured["user_prompt"] = kwargs.get("user_prompt", "")
            return mock_result

        with patch("services.ai.feedback_generator.call_ai", side_effect=capture_call):
            generate_feedback(SAMPLE_ESSAY, "Essay")

        prompt = captured.get("user_prompt", "")
        assert "argument" in prompt
        assert "structure" in prompt
        assert "evidence" in prompt
        assert "clarity" in prompt


# ── Scoring consistency tests ─────────────────────────────────────────────────

class TestScoringConsistency:

    def test_same_essay_same_mock_gives_same_score(self):
        """Same mock → same score (deterministic mock behaviour)."""
        from services.ai.feedback_generator import generate_feedback

        mock_result = _mock_feedback_response(overall_score=7.5)
        with patch("services.ai.feedback_generator.call_ai", return_value=mock_result):
            result1 = generate_feedback(SAMPLE_ESSAY, "Essay")
            result2 = generate_feedback(SAMPLE_ESSAY, "Essay")

        assert result1.overall_score == result2.overall_score

    def test_different_essays_can_give_different_scores(self):
        """Different quality essays get different scores from AI."""
        from services.ai.feedback_generator import generate_feedback

        weak_mock = _mock_feedback_response(overall_score=4.0)
        strong_mock = _mock_feedback_response(overall_score=9.0)

        with patch("services.ai.feedback_generator.call_ai", return_value=weak_mock):
            weak_result = generate_feedback("Poor essay with no argument.", "Weak Essay")

        with patch("services.ai.feedback_generator.call_ai", return_value=strong_mock):
            strong_result = generate_feedback(SAMPLE_ESSAY, "Strong Essay")

        assert strong_result.overall_score > weak_result.overall_score

    def test_score_is_float_not_integer(self):
        """Overall score is returned as a float."""
        from services.ai.feedback_generator import generate_feedback

        mock_result = _mock_feedback_response(overall_score=7.5)
        with patch("services.ai.feedback_generator.call_ai", return_value=mock_result):
            result = generate_feedback(SAMPLE_ESSAY, "Essay")

        assert isinstance(result.overall_score, float)

    def test_criterion_scores_are_floats(self):
        """All criterion scores are floats."""
        from services.ai.feedback_generator import generate_feedback

        mock_result = _mock_feedback_response()
        with patch("services.ai.feedback_generator.call_ai", return_value=mock_result):
            result = generate_feedback(SAMPLE_ESSAY, "Essay")

        for c in result.criteria:
            assert isinstance(c.score, float), f"{c.criterion} score is not float"


# ── Integration tests: submit → generate → retrieve ──────────────────────────

class TestFeedbackIntegration:

    def test_submit_text_returns_feedback(
        self, client: TestClient, db_session: Session
    ):
        """POST /submit with text_content returns feedback with all fields."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)

        mock_result = _mock_feedback_response()
        with patch("services.feedback_service.generate_feedback", return_value=mock_result):
            response = client.post(
                "/api/feedback/submit",
                data={
                    "course_id": str(course.id),
                    "title": "Climate Change Essay",
                    "text_content": SAMPLE_ESSAY,
                },
            )

        assert response.status_code == 201
        data = response.json()
        assert "submission_id" in data
        assert "overall_score" in data
        assert "criteria" in data
        assert len(data["criteria"]) == 4

    def test_submit_saves_submission_to_db(
        self, client: TestClient, db_session: Session
    ):
        """Submitting saves an AssignmentSubmission record."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)

        mock_result = _mock_feedback_response()
        with patch("services.feedback_service.generate_feedback", return_value=mock_result):
            client.post(
                "/api/feedback/submit",
                data={
                    "course_id": str(course.id),
                    "title": "My Essay",
                    "text_content": SAMPLE_ESSAY,
                },
            )

        submission = db_session.exec(
            select(AssignmentSubmission).where(AssignmentSubmission.user_id == user.id)
        ).first()
        assert submission is not None
        assert submission.title == "My Essay"
        assert SAMPLE_ESSAY.strip() in (submission.text_content or "")

    def test_submit_saves_feedback_to_db(
        self, client: TestClient, db_session: Session
    ):
        """Submitting saves AssignmentFeedback with correct overall score."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)

        mock_result = _mock_feedback_response(overall_score=8.5)
        with patch("services.feedback_service.generate_feedback", return_value=mock_result):
            response = client.post(
                "/api/feedback/submit",
                data={
                    "course_id": str(course.id),
                    "title": "Essay",
                    "text_content": SAMPLE_ESSAY,
                },
            )

        submission_id = response.json()["submission_id"]
        feedback = db_session.exec(
            select(AssignmentFeedback).where(
                AssignmentFeedback.submission_id == submission_id
            )
        ).first()
        assert feedback is not None
        assert feedback.overall_score == 8.5

    def test_submit_saves_all_criteria_scores(
        self, client: TestClient, db_session: Session
    ):
        """All 4 criteria scores are saved to FeedbackCriteriaScore table."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)

        mock_result = _mock_feedback_response()
        with patch("services.feedback_service.generate_feedback", return_value=mock_result):
            response = client.post(
                "/api/feedback/submit",
                data={
                    "course_id": str(course.id),
                    "title": "Essay",
                    "text_content": SAMPLE_ESSAY,
                },
            )

        submission_id = response.json()["submission_id"]
        feedback = db_session.exec(
            select(AssignmentFeedback).where(
                AssignmentFeedback.submission_id == submission_id
            )
        ).first()
        scores = db_session.exec(
            select(FeedbackCriteriaScore).where(
                FeedbackCriteriaScore.feedback_id == feedback.id
            )
        ).all()
        assert len(scores) == 4
        criterion_names = {s.criterion.value for s in scores}
        assert criterion_names == {"argument", "structure", "evidence", "clarity"}

    def test_retrieve_feedback_by_submission_id(
        self, client: TestClient, db_session: Session
    ):
        """GET /{submission_id} returns correct feedback for a submission."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)

        mock_result = _mock_feedback_response(overall_score=7.0)
        with patch("services.feedback_service.generate_feedback", return_value=mock_result):
            submit_response = client.post(
                "/api/feedback/submit",
                data={
                    "course_id": str(course.id),
                    "title": "Essay",
                    "text_content": SAMPLE_ESSAY,
                },
            )

        submission_id = submit_response.json()["submission_id"]
        response = client.get(f"/api/feedback/{submission_id}")
        assert response.status_code == 200
        data = response.json()
        assert data["submission_id"] == submission_id
        assert data["overall_score"] == 7.0
        assert len(data["criteria"]) == 4

    def test_list_all_submissions_returns_submitted(
        self, client: TestClient, db_session: Session
    ):
        """GET /all returns all submissions for the current user."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)

        mock_result = _mock_feedback_response()
        with patch("services.feedback_service.generate_feedback", return_value=mock_result):
            client.post(
                "/api/feedback/submit",
                data={
                    "course_id": str(course.id),
                    "title": "Essay 1",
                    "text_content": SAMPLE_ESSAY,
                },
            )
            client.post(
                "/api/feedback/submit",
                data={
                    "course_id": str(course.id),
                    "title": "Essay 2",
                    "text_content": SAMPLE_ESSAY,
                },
            )

        response = client.get("/api/feedback/all")
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 2
        titles = {s["title"] for s in data}
        assert "Essay 1" in titles
        assert "Essay 2" in titles

    def test_submit_docx_file_extracts_and_marks(
        self, client: TestClient, db_session: Session
    ):
        """Submitting a DOCX file extracts text and generates feedback."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)

        docx_bytes = _make_docx_bytes(SAMPLE_ESSAY.strip())
        mock_result = _mock_feedback_response()

        with patch("services.feedback_service.generate_feedback", return_value=mock_result):
            response = client.post(
                "/api/feedback/submit",
                data={"course_id": str(course.id), "title": "DOCX Essay"},
                files={
                    "file": (
                        "essay.docx",
                        docx_bytes,
                        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                    )
                },
            )

        assert response.status_code == 201
        data = response.json()
        assert data["overall_score"] == 7.5

    def test_submit_requires_text_or_file(
        self, client: TestClient, db_session: Session
    ):
        """Submitting with neither text nor file returns 400."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)

        response = client.post(
            "/api/feedback/submit",
            data={"course_id": str(course.id), "title": "Empty Essay"},
        )
        assert response.status_code == 400

    def test_feedback_strengths_saved_as_list(
        self, client: TestClient, db_session: Session
    ):
        """Strengths are saved and returned as a list."""
        user = _register_and_auth(client, db_session)
        course = _create_course(db_session, user.id)

        mock_result = _mock_feedback_response()
        with patch("services.feedback_service.generate_feedback", return_value=mock_result):
            response = client.post(
                "/api/feedback/submit",
                data={
                    "course_id": str(course.id),
                    "title": "Essay",
                    "text_content": SAMPLE_ESSAY,
                },
            )

        data = response.json()
        assert isinstance(data["strengths"], list)
        assert len(data["strengths"]) == 3
        assert isinstance(data["improvements"], list)
        assert isinstance(data["next_steps"], list)

    def test_get_feedback_404_for_unknown_submission(
        self, client: TestClient, db_session: Session
    ):
        """GET /{submission_id} returns 404 for nonexistent submission."""
        _register_and_auth(client, db_session)
        response = client.get("/api/feedback/9999")
        assert response.status_code == 404
