from fastapi import HTTPException, UploadFile
from sqlmodel import Session, select

from models.submission import AssignmentFeedback, AssignmentSubmission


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
    ) -> AssignmentSubmission:
        if not file and not text_content:
            raise HTTPException(
                status_code=400, detail="Provide either a file or text content"
            )
        submission = AssignmentSubmission(
            user_id=user_id,
            course_id=course_id,
            title=title,
            text_content=text_content,
            file_url=f"pending/{file.filename}" if file else None,
        )
        self.db.add(submission)
        self.db.commit()
        self.db.refresh(submission)
        # TODO: enqueue AI feedback generation
        return submission

    def get_feedback(self, submission_id: int, user_id: int) -> AssignmentFeedback:
        submission = self.db.get(AssignmentSubmission, submission_id)
        if not submission or submission.user_id != user_id:
            raise HTTPException(status_code=404, detail="Submission not found")
        feedback = self.db.exec(
            select(AssignmentFeedback).where(
                AssignmentFeedback.submission_id == submission_id
            )
        ).first()
        if not feedback:
            raise HTTPException(status_code=404, detail="Feedback not yet generated")
        return feedback

    def list_by_course(
        self, course_id: int, user_id: int
    ) -> list[AssignmentSubmission]:
        return self.db.exec(
            select(AssignmentSubmission).where(
                AssignmentSubmission.course_id == course_id,
                AssignmentSubmission.user_id == user_id,
            )
        ).all()
