import logging

from fastapi import HTTPException
from sqlmodel import Session

from models.question import GeneratedQuestion, QuestionType, UserAttempt
from schemas.question_schemas import (
    AttemptRequest,
    QuestionFilterParams,
    QuestionGenerationRequest,
)
from services.question_generation_service import QuestionGenerationService

logger = logging.getLogger(__name__)


class QuestionService:
    def __init__(self, db: Session):
        self.db = db

    def generate(
        self,
        request: QuestionGenerationRequest,
        user_id: int,
    ) -> tuple[list[GeneratedQuestion], dict]:
        gen_service = QuestionGenerationService(self.db)
        try:
            questions, stats = gen_service.generate(request)
        except ValueError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc
        return questions, stats

    def submit_attempt(self, request: AttemptRequest, user_id: int) -> dict:
        question = self.db.get(GeneratedQuestion, request.question_id)
        if not question:
            raise HTTPException(status_code=404, detail="Question not found")

        score: float | None = None
        feedback: str | None = None

        if question.question_type == QuestionType.MULTIPLE_CHOICE:
            # Compare first character (option letter) case-insensitively
            is_correct = (
                request.answer_text.strip()[:1].upper()
                == question.correct_answer.strip()[:1].upper()
            )
            score = 1.0 if is_correct else 0.0
            feedback = (
                "Correct!"
                if is_correct
                else f"Incorrect. The correct answer is {question.correct_answer}."
            )
        else:
            from services.ai.answer_scorer import score_answer
            try:
                result = score_answer(
                    question.question_text,
                    question.correct_answer,
                    request.answer_text,
                )
                score = result.score
                feedback = result.feedback
            except Exception as e:
                logger.warning("AI scoring failed for question %d: %s", request.question_id, e)

        attempt = UserAttempt(
            question_id=request.question_id,
            user_id=user_id,
            answer_text=request.answer_text,
            score=score,
            feedback=feedback,
        )
        self.db.add(attempt)
        self.db.commit()
        self.db.refresh(attempt)

        return {
            "id": attempt.id,
            "score": attempt.score,
            "feedback": attempt.feedback,
            "correct_answer": question.correct_answer,
            "explanation": question.explanation,
        }

    def list_by_course(
        self,
        course_id: int,
        filters: QuestionFilterParams | None = None,
    ) -> tuple[list[GeneratedQuestion], int]:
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
