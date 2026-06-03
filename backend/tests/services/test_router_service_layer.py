"""Tests for router-layer logic moved into services (WS7, X-A1)."""

import pytest
from fastapi import HTTPException
from sqlmodel import Session

from models.content import (
    CourseMaterial,
    MaterialType,
    ProcessingStatus,
    Topic,
    Transcript,
    TranscriptSegment,
)
from models.course import Course
from models.submission import (
    AssignmentFeedback,
    AssignmentSubmission,
    FeedbackCriteriaScore,
    FeedbackCriterion,
)


def _material(db: Session, mtype=MaterialType.LECTURE_RECORDING) -> CourseMaterial:
    course = Course(name="C", code="C1", university="U", semester="S1", owner_id=1)
    db.add(course)
    db.commit()
    db.refresh(course)
    mat = CourseMaterial(
        course_id=course.id,
        title="lec",
        type=mtype,
        file_url="https://s/x",
        processing_status=ProcessingStatus.COMPLETED,
    )
    db.add(mat)
    db.commit()
    db.refresh(mat)
    return mat


def test_content_service_get_topics_ordered(db_session: Session):
    from services.content_service import ContentService

    mat = _material(db_session)
    db_session.add(Topic(material_id=mat.id, title="B", start_time=10, end_time=20))
    db_session.add(Topic(material_id=mat.id, title="A", start_time=0, end_time=9))
    db_session.commit()

    topics = ContentService(db_session).get_topics(mat.id)
    assert [t.title for t in topics] == ["A", "B"]  # ordered by start_time


def test_content_service_get_transcript(db_session: Session):
    from services.content_service import ContentService

    mat = _material(db_session)
    tr = Transcript(material_id=mat.id, content="hello world", language="en")
    db_session.add(tr)
    db_session.commit()
    db_session.refresh(tr)
    db_session.add(
        TranscriptSegment(
            transcript_id=tr.id, index=0, start_time=0, end_time=1, text="hello"
        )
    )
    db_session.add(
        TranscriptSegment(
            transcript_id=tr.id, index=1, start_time=1, end_time=2, text="world"
        )
    )
    db_session.commit()

    result = ContentService(db_session).get_transcript(mat.id)
    assert result["content"] == "hello world"
    assert [s["text"] for s in result["segments"]] == ["hello", "world"]


def test_content_service_get_transcript_404(db_session: Session):
    from services.content_service import ContentService

    mat = _material(db_session)
    with pytest.raises(HTTPException) as exc:
        ContentService(db_session).get_transcript(mat.id)
    assert exc.value.status_code == 404


def test_feedback_service_list_all_for_user(db_session: Session):
    from services.feedback_service import FeedbackService

    sub = AssignmentSubmission(
        user_id=7, course_id=1, title="Essay", text_content="body"
    )
    db_session.add(sub)
    db_session.commit()
    db_session.refresh(sub)
    fb = AssignmentFeedback(
        submission_id=sub.id,
        overall_score=8.0,
        overall_grade="B",
        overall_comments="good",
        strengths=["s"],
        improvements=["i"],
        next_steps=["n"],
    )
    db_session.add(fb)
    db_session.commit()
    db_session.refresh(fb)
    db_session.add(
        FeedbackCriteriaScore(
            feedback_id=fb.id,
            criterion=FeedbackCriterion.ARGUMENT,
            score=8.0,
            comments="c",
        )
    )
    db_session.commit()

    items = FeedbackService(db_session).list_all_for_user(user_id=7)
    assert len(items) == 1
    assert items[0]["overall_grade"] == "B"
    assert items[0]["criteria"][0]["score"] == 8.0


def test_question_service_material_titles(db_session: Session):
    from services.question_service import QuestionService

    m1 = _material(db_session, MaterialType.PDF)
    m2 = _material(db_session, MaterialType.PDF)
    titles = QuestionService(db_session).material_titles([m1.id, m2.id, None, 9999])
    assert titles[m1.id] == "lec"
    assert titles[m2.id] == "lec"
    assert QuestionService(db_session).material_title(9999) == "Unknown"
