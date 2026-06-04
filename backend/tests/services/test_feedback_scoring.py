"""Tests for 1-10 feedback scoring + letter grade (WS6, M4-R2)."""

import asyncio
from unittest.mock import patch

import pytest
from pydantic import ValidationError
from sqlmodel import Session, select

from models.course import Course
from models.submission import AssignmentFeedback
from models.user import User
from services.ai.feedback_generator import (
    CriterionFeedback,
    FeedbackResponse,
    score_to_grade,
)


def _feedback(overall: float = 8.0) -> FeedbackResponse:
    fb = FeedbackResponse(
        overall_score=overall,
        overall_comments="Solid work.",
        criteria=[
            CriterionFeedback(criterion="argument", score=8.0, comments="c"),
            CriterionFeedback(criterion="structure", score=7.0, comments="c"),
            CriterionFeedback(criterion="evidence", score=6.5, comments="c"),
            CriterionFeedback(criterion="clarity", score=7.5, comments="c"),
        ],
        strengths=["a"],
        improvements=["b"],
        next_steps=["c"],
    )
    # Mirror generate_feedback, which sets the grade from the overall score.
    fb.overall_grade = score_to_grade(overall)
    return fb


def test_score_to_grade_boundaries():
    assert score_to_grade(9.0) == "A"
    assert score_to_grade(8.5) == "A"
    assert score_to_grade(7.0) == "B"
    assert score_to_grade(6.0) == "C"
    assert score_to_grade(4.0) == "D"
    assert score_to_grade(2.0) == "F"


def test_overall_score_must_be_1_to_10():
    with pytest.raises(ValidationError):
        _feedback(overall=55.0)  # old 0-100 scale value is now invalid
    with pytest.raises(ValidationError):
        _feedback(overall=0.0)


def test_criterion_score_out_of_range_rejected():
    with pytest.raises(ValidationError):
        FeedbackResponse(
            overall_score=7.0,
            overall_comments="x",
            criteria=[
                CriterionFeedback(criterion="argument", score=80, comments="c"),
                CriterionFeedback(criterion="structure", score=7, comments="c"),
                CriterionFeedback(criterion="evidence", score=7, comments="c"),
                CriterionFeedback(criterion="clarity", score=7, comments="c"),
            ],
            strengths=["a"],
            improvements=["b"],
            next_steps=["c"],
        )


def test_generate_feedback_sets_letter_grade():
    from services.ai import feedback_generator

    with patch.object(feedback_generator, "call_ai", return_value=_feedback(8.0)):
        result = feedback_generator.generate_feedback("essay text", "Essay")
    assert result.overall_score == 8.0
    assert result.overall_grade == "B"


def test_submit_persists_overall_grade(db_session: Session):
    user = User(email="f@uni.edu", password_hash="x", name="F")
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    course = Course(
        name="C", code="C1", university="U", semester="S1", owner_id=user.id
    )
    db_session.add(course)
    db_session.commit()
    db_session.refresh(course)

    from services.feedback_service import FeedbackService

    with patch(
        "services.feedback_service.generate_feedback", return_value=_feedback(9.0)
    ):
        result = asyncio.run(
            FeedbackService(db_session).submit(
                course_id=course.id,
                title="My Essay",
                file=None,
                text_content="This is the body of my essay about gradient descent.",
                user_id=user.id,
            )
        )

    assert result["overall_score"] == 9.0
    assert result["overall_grade"] == "A"

    saved = db_session.exec(select(AssignmentFeedback)).first()
    assert saved.overall_grade == "A"
