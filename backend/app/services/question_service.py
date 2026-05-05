from fastapi import HTTPException
from sqlmodel import Session, select

from models.question import GeneratedQuestion, UserAttempt
from schemas.question_schemas import (
    AttemptRequest,
    QuestionFilterParams,
    QuestionGenerationRequest,
)
from services.question_generation_service import QuestionGenerationService

class QuestionService:
    def __init__(self, db: Session):
        self.db = db

    def generate(
        self,
        request: QuestionGenerationRequest,
        user_id: int,                   # kept in signature for auth/audit; not used yet
    ) -> tuple[list[GeneratedQuestion], dict]:
        gen_service = QuestionGenerationService(self.db)
        try:
            questions, stats = gen_service.generate(request)
        except ValueError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc
        return questions, stats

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

    def list_by_course(
        self,
        course_id: int,
        filters: QuestionFilterParams | None = None,
    ) -> tuple[list[GeneratedQuestion], int]:                   #returns paged question
        gen_service = QuestionGenerationService(self.db)
        f = filters or QuestionFilterParams()
        return gen_service.list_for_course(
            course_id=course_id,
            unit=f.unit,
            difficulty=f.difficulty,
            question_type=f.question_type,
            source_material_id=f.source_material_id,
            limit=f.limit,
            offset=f.offset,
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
