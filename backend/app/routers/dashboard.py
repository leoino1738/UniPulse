from typing import Annotated
from fastapi import APIRouter, Depends
from sqlmodel import Session, select, func
from models.base import get_session
from models.user import User
from models.submission import AssignmentSubmission, AssignmentFeedback
from models.question import GeneratedQuestion, UserAttempt
from models.course import Course
from services.auth_service import get_current_user

router = APIRouter()


@router.get("/stats")
async def get_dashboard_stats(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    """Returns score trend, weak topics, and summary stats for the dashboard."""

    # ── Score trend (last 8 submissions) ────────────────────────────────────
    submissions = db.exec(
        select(AssignmentSubmission, AssignmentFeedback)
        .join(AssignmentFeedback, AssignmentFeedback.submission_id == AssignmentSubmission.id)
        .where(AssignmentSubmission.user_id == current_user.id)
        .order_by(AssignmentSubmission.id.asc())
    ).all()

    score_trend = [
        round(fb.overall_score * 10)
        for _, fb in submissions
        if fb.overall_score is not None
    ][-8:]  # last 8

    avg_score = round(sum(score_trend) / len(score_trend)) if score_trend else None

    # ── Weak topics from quiz attempts ───────────────────────────────────────
    attempts = db.exec(
        select(UserAttempt, GeneratedQuestion, Course)
        .join(GeneratedQuestion, GeneratedQuestion.id == UserAttempt.question_id)
        .join(Course, Course.id == GeneratedQuestion.course_id)
        .where(UserAttempt.user_id == current_user.id)
        .where(UserAttempt.score.is_not(None))
    ).all()

    # Group by (unit, course) and compute avg score
    topic_scores: dict[tuple, list[float]] = {}
    topic_meta: dict[tuple, dict] = {}
    for attempt, question, course in attempts:
        key = (question.unit or question.question_text[:40], course.id)
        topic_scores.setdefault(key, []).append(attempt.score or 0)
        topic_meta[key] = {"course_code": course.code, "course_id": course.id}

    weak_topics = []
    for (topic, course_id), scores in topic_scores.items():
        avg = round(sum(scores) / len(scores) * 100)
        if avg < 70:
            weak_topics.append({
                "topic": topic,
                "course_code": topic_meta[(topic, course_id)]["course_code"],
                "course_id": course_id,
                "accuracy": avg,
            })
    weak_topics = sorted(weak_topics, key=lambda t: t["accuracy"])[:3]

    # ── Streak (consecutive days with any activity) ─────────────────────────
    from datetime import date, timedelta
    from sqlmodel import text

    activity_days = set()

    # Quiz attempt days
    attempt_rows = db.exec(
        select(func.date(UserAttempt.created_at))
        .where(UserAttempt.user_id == current_user.id)
    ).all()
    for row in attempt_rows:
        if row:
            activity_days.add(row)

    # Submission days
    sub_rows = db.exec(
        select(func.date(AssignmentSubmission.created_at))
        .where(AssignmentSubmission.user_id == current_user.id)
    ).all()
    for row in sub_rows:
        if row:
            activity_days.add(row)

    # Count consecutive days back from today
    streak = 0
    today = date.today()
    check = today
    while check in activity_days:
        streak += 1
        check -= timedelta(days=1)
    # Also count yesterday onwards if not active today
    if today not in activity_days:
        check = today - timedelta(days=1)
        while check in activity_days:
            streak += 1
            check -= timedelta(days=1)

    return {
        "score_trend": score_trend,
        "avg_score": avg_score,
        "weak_topics": weak_topics,
        "total_submissions": len(score_trend),
        "streak": streak,
    }
