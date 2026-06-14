"""Tests for NotesService and the Summary/StudyNote separation (WS2).

Notes (Module 3) live in the StudyNote table; the lecture executive summary
(Module 1) lives in Summary. Generating one must never overwrite the other.
"""

import json
from unittest.mock import MagicMock, patch

from sqlmodel import Session

from models.content import (
    CourseMaterial,
    MaterialType,
    ProcessingStatus,
    StudyNote,
    Summary,
)
from models.course import Course


def _material(
    db: Session, text: str = "Neural networks adjust weights via gradient descent."
) -> CourseMaterial:
    course = Course(name="C", code="C101", university="U", semester="S1", owner_id=1)
    db.add(course)
    db.commit()
    db.refresh(course)
    material = CourseMaterial(
        course_id=course.id,
        title="lecture.pdf",
        type=MaterialType.PDF,
        file_url="https://spaces.example.com/m/1/lecture.pdf",
        processing_status=ProcessingStatus.COMPLETED,
        extracted_text=text,
    )
    db.add(material)
    db.commit()
    db.refresh(material)
    return material


def _mock_notes_result():
    section = MagicMock()
    section.model_dump.return_value = {
        "heading": "Backpropagation",
        "summary": "Computes gradients via the chain rule.",
        "key_terms": ["gradient", "chain rule"],
    }
    result = MagicMock()
    result.sections = [section]
    result.key_concepts = ["backpropagation", "gradient descent"]
    return result


def test_generate_notes_writes_studynote_not_summary(db_session: Session):
    from services.notes_service import NotesService

    material = _material(db_session)

    with patch(
        "services.notes_service.generate_notes", return_value=_mock_notes_result()
    ):
        NotesService(db_session).generate(material.course_id, material.id)

    note = db_session.query(StudyNote).filter_by(material_id=material.id).first()
    assert note is not None
    sections = json.loads(note.content)
    assert sections[0]["heading"] == "Backpropagation"

    # Notes must NOT have created/clobbered a Summary row.
    assert db_session.query(Summary).filter_by(material_id=material.id).first() is None


def test_summary_and_notes_coexist_without_clobber(db_session: Session):
    """The original bug: notes and summary shared one Summary row. Now both
    can exist for the same material, each with its own content."""
    from services.content_service import ContentService
    from services.notes_service import NotesService

    material = _material(db_session)

    summary_ai = MagicMock()
    summary_ai.summary = "- Lecture is about neural networks\n- Weights are learned"
    summary_ai.key_concepts = ["neural networks"]

    with patch("services.ai.base_ai_service.call_ai", return_value=summary_ai):
        ContentService(db_session).generate_summary(material.id)

    with patch(
        "services.notes_service.generate_notes", return_value=_mock_notes_result()
    ):
        NotesService(db_session).generate(material.course_id, material.id)

    summary = db_session.query(Summary).filter_by(material_id=material.id).first()
    note = db_session.query(StudyNote).filter_by(material_id=material.id).first()

    assert summary is not None and note is not None
    # Summary keeps the executive summary; StudyNote keeps the sections JSON.
    assert summary.content.startswith("- Lecture is about neural networks")
    assert json.loads(note.content)[0]["heading"] == "Backpropagation"
    assert summary.content != note.content
