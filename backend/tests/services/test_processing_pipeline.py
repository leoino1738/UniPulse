from unittest.mock import patch, MagicMock

from sqlmodel import Session

from models.content import CourseMaterial, MaterialType, ProcessingStatus, Summary
from models.course import Course
from services.content_pipeline.orchestrator import process_material


def _setup_material(
    db_session: Session,
    material_type: MaterialType = MaterialType.PDF,
) -> CourseMaterial:
    course = Course(
        name="Test", code="T101", university="UNSW", semester="S1", owner_id=1
    )
    db_session.add(course)
    db_session.commit()
    db_session.refresh(course)

    material = CourseMaterial(
        course_id=course.id,
        title="test_file",
        type=material_type,
        file_url="https://spaces.example.com/materials/1/test.pdf",
        processing_status=ProcessingStatus.PENDING,
    )
    db_session.add(material)
    db_session.commit()
    db_session.refresh(material)
    return material


@patch("services.ai.base_ai_service.call_ai")
@patch(
    "services.content_pipeline.orchestrator._extract_text",
    return_value="Extracted text here",
)
@patch("services.content_pipeline.orchestrator.Session")
def test_successful_processing(
    mock_session_cls, mock_extract, mock_call_ai, db_session: Session
):
    """PENDING → PROCESSING → COMPLETED with a real (mocked-AI) summary created."""
    material = _setup_material(db_session)

    # Make the orchestrator use our test session
    mock_session_cls.return_value.__enter__ = MagicMock(return_value=db_session)
    mock_session_cls.return_value.__exit__ = MagicMock(return_value=False)

    # The orchestrator now generates the summary via ContentService → call_ai.
    mock_result = MagicMock()
    mock_result.summary = "- Key point one\n- Key point two"
    mock_result.key_concepts = ["alpha", "beta"]
    mock_call_ai.return_value = mock_result

    process_material(material.id)

    db_session.refresh(material)
    assert material.processing_status == ProcessingStatus.COMPLETED
    assert material.extracted_text == "Extracted text here"

    # A real summary (not the old stub) should be created.
    summary = db_session.query(Summary).filter_by(material_id=material.id).first()
    assert summary is not None
    assert summary.content == "- Key point one\n- Key point two"


@patch(
    "services.content_pipeline.orchestrator._extract_text",
    side_effect=RuntimeError("Corrupted file"),
)
@patch("services.content_pipeline.orchestrator.Session")
def test_failed_processing(mock_session_cls, mock_extract, db_session: Session):
    """PENDING → PROCESSING → FAILED with error message."""
    material = _setup_material(db_session)

    mock_session_cls.return_value.__enter__ = MagicMock(return_value=db_session)
    mock_session_cls.return_value.__exit__ = MagicMock(return_value=False)

    process_material(material.id)

    db_session.refresh(material)
    assert material.processing_status == ProcessingStatus.FAILED
    assert material.error_message == "Corrupted file"


@patch("services.content_pipeline.orchestrator.Session")
def test_process_nonexistent_material(mock_session_cls, db_session: Session):
    """Processing a non-existent material should not raise."""
    mock_session_cls.return_value.__enter__ = MagicMock(return_value=db_session)
    mock_session_cls.return_value.__exit__ = MagicMock(return_value=False)

    # Should not raise
    process_material(99999)
