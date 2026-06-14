from datetime import date, timedelta

from sqlmodel import Session, func, select

from models.course import Course
from models.question import GeneratedQuestion, UserAttempt
from models.submission import AssignmentFeedback, AssignmentSubmission


class DashboardService:
    def __init__(self, db: Session):
        self.db = db

    def get_stats(self, user_id: int) -> dict:
        """Returns score trend, weak topics, and summary stats for the dashboard."""

        # ── Score trend (last 8 submissions) ────────────────────────────────────
        submissions = self.db.exec(
            select(AssignmentSubmission, AssignmentFeedback)
            .join(
                AssignmentFeedback,
                AssignmentFeedback.submission_id == AssignmentSubmission.id,
            )
            .where(AssignmentSubmission.user_id == user_id)
            .order_by(AssignmentSubmission.id.asc())
        ).all()

        score_trend = [
            round(fb.overall_score)
            for _, fb in submissions
            if fb.overall_score is not None
        ][-8:]  # last 8

        avg_score = round(sum(score_trend) / len(score_trend)) if score_trend else None

        # ── Weak topics from quiz attempts ───────────────────────────────────────
        attempts = self.db.exec(
            select(UserAttempt, GeneratedQuestion, Course)
            .join(GeneratedQuestion, GeneratedQuestion.id == UserAttempt.question_id)
            .join(Course, Course.id == GeneratedQuestion.course_id)
            .where(UserAttempt.user_id == user_id)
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
                weak_topics.append(
                    {
                        "topic": topic,
                        "course_code": topic_meta[(topic, course_id)]["course_code"],
                        "course_id": course_id,
                        "accuracy": avg,
                    }
                )
        weak_topics = sorted(weak_topics, key=lambda t: t["accuracy"])[:3]

        # ── Streak (consecutive days with any activity) ─────────────────────────
        activity_days = set()

        # Quiz attempt days
        attempt_rows = self.db.exec(
            select(func.date(UserAttempt.created_at)).where(
                UserAttempt.user_id == user_id
            )
        ).all()
        for row in attempt_rows:
            if row:
                activity_days.add(row)

        # Submission days
        sub_rows = self.db.exec(
            select(func.date(AssignmentSubmission.created_at)).where(
                AssignmentSubmission.user_id == user_id
            )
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
