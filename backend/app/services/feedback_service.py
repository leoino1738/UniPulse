import logging
from fastapi import HTTPException, UploadFile
from sqlmodel import Session, select
from models.submission import AssignmentFeedback, AssignmentSubmission, FeedbackCriteriaScore, FeedbackCriterion
from services.ai.feedback_generator import generate_feedback

logger = logging.getLogger(__name__)

class FeedbackService:
    def __init__(self, db: Session):
        self.db = db

    async def submit(
        self,
        course_id: int,
        title: str,
        file: UploadFile | None,
        text_content: str | None,
        user_id: int,
    ) -> dict:
        if not text_content:
            raise HTTPException(status_code=400, detail="Please provide text content for marking.")

        submission = AssignmentSubmission(
            user_id=user_id,
            course_id=course_id,
            title=title,
            text_content=text_content,
        )
        self.db.add(submission)
        self.db.commit()
        self.db.refresh(submission)

        try:
            ai_result = generate_feedback(text_content, title)

            feedback = AssignmentFeedback(
                submission_id=submission.id,
                overall_score=ai_result.overall_score,
                overall_comments=ai_result.overall_comments,
            )
            self.db.add(feedback)
            self.db.commit()
            self.db.refresh(feedback)

            for c in ai_result.criteria:
                try:
                    criterion_enum = FeedbackCriterion(c.criterion)
                except ValueError:
                    continue
                score = FeedbackCriteriaScore(
                    feedback_id=feedback.id,
                    criterion=criterion_enum,
                    score=c.score,
                    comments=c.comments,
                    suggestions=c.suggestions,
                )
                self.db.add(score)
            self.db.commit()

            return {
                "submission_id": submission.id,
                "overall_score": feedback.overall_score,
                "overall_comments": feedback.overall_comments,
                "criteria": [
                    {
                        "criterion": s.criterion,
                        "score": s.score,
                        "comments": s.comments,
                        "suggestions": s.suggestions,
                    }
                    for s in self.db.exec(
                        select(FeedbackCriteriaScore).where(FeedbackCriteriaScore.feedback_id == feedback.id)
                    ).all()
                ],
            }
        except Exception as e:
            logger.error(f"AI feedback failed: {e}")
            raise HTTPException(status_code=500, detail=f"AI marking failed: {str(e)}")

    def get_feedback(self, submission_id: int, user_id: int) -> dict:
        submission = self.db.get(AssignmentSubmission, submission_id)
        if not submission or submission.user_id != user_id:
            raise HTTPException(status_code=404, detail="Submission not found")

        feedback = self.db.exec(
            select(AssignmentFeedback).where(AssignmentFeedback.submission_id == submission_id)
        ).first()
        if not feedback:
            raise HTTPException(status_code=404, detail="Feedback not yet generated")

        criteria = self.db.exec(
            select(FeedbackCriteriaScore).where(FeedbackCriteriaScore.feedback_id == feedback.id)
        ).all()

        return {
            "submission_id": submission_id,
            "overall_score": feedback.overall_score,
            "overall_comments": feedback.overall_comments,
            "criteria": [
                {
                    "criterion": s.criterion,
                    "score": s.score,
                    "comments": s.comments,
                    "suggestions": s.suggestions,
                }
                for s in criteria
            ],
        }

    def list_by_course(self, course_id: int, user_id: int) -> list:
        return self.db.exec(
            select(AssignmentSubmission).where(
                AssignmentSubmission.course_id == course_id,
                AssignmentSubmission.user_id == user_id,
            )
        ).all()
