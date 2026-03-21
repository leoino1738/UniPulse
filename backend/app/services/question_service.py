from fastapi import HTTPException
from sqlmodel import Session, select

from models.question import GeneratedQuestion, UserAttempt
from schemas.question_schemas import AttemptRequest, QuestionGenerationRequest


class QuestionService:
    def __init__(self, db: Session):
        self.db = db

    def generate(
        self, request: QuestionGenerationRequest, user_id: int
    ) -> list[GeneratedQuestion]:
        # TODO: wire up AI question generation pipeline
        raise HTTPException(
            status_code=501, detail="Question generation not yet implemented"
        )

    def submit_attempt(self, request: AttemptRequest, user_id: int) -> UserAttempt:
        question = self.db.get(GeneratedQuestion, request.question_id)
        if not question:
            raise HTTPException(status_code=404, detail="Question not found")
        attempt = UserAttempt(
            question_id=request.question_id,
            user_id=user_id,
            answer_text=request.answer_text,
        )
        self.db.add(attempt)
        self.db.commit()
        self.db.refresh(attempt)
        return attempt

    def list_by_course(self, course_id: int) -> list[GeneratedQuestion]:
        return self.db.exec(
            select(GeneratedQuestion).where(GeneratedQuestion.course_id == course_id)
        ).all()
