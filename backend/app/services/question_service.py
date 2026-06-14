import logging

from fastapi import HTTPException
from sqlmodel import Session, select

from models.content import CourseMaterial
from models.question import GeneratedQuestion, QuestionType, UserAttempt
from schemas.question_schemas import (
    AttemptHistoryItem,
    AttemptHistoryResponse,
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
                logger.warning(
                    "AI scoring failed for question %d: %s", request.question_id, e
                )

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

    def material_title(self, material_id: int) -> str:
        """Resolve a single material's title (keeps the router out of the DB)."""
        material = self.db.get(CourseMaterial, material_id)
        return material.title if material else "Unknown"

    def material_titles(self, material_ids) -> dict[int, str]:
        """Resolve titles for a set of material ids."""
        ids = {mid for mid in material_ids if mid is not None}
        if not ids:
            return {}
        rows = self.db.exec(
            select(CourseMaterial).where(CourseMaterial.id.in_(ids))
        ).all()
        return {m.id: m.title for m in rows}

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

    def list_attempts_by_course(
        self,
        course_id: int,
        user_id: int,
    ) -> AttemptHistoryResponse:
        """Return the current user's attempts on questions from the given course."""
        rows = self.db.exec(
            select(UserAttempt, GeneratedQuestion, CourseMaterial)
            .join(
                GeneratedQuestion,
                GeneratedQuestion.id == UserAttempt.question_id,
            )
            .join(
                CourseMaterial,
                CourseMaterial.id == GeneratedQuestion.source_material_id,
                isouter=True,
            )
            .where(
                UserAttempt.user_id == user_id,
                GeneratedQuestion.course_id == course_id,
            )
            .order_by(UserAttempt.created_at.desc())
        ).all()

        items: list[AttemptHistoryItem] = []
        for attempt, question, material in rows:
            items.append(
                AttemptHistoryItem(
                    attempt_id=attempt.id,
                    question_id=question.id,
                    question_text=question.question_text,
                    question_type=question.question_type,
                    answer_text=attempt.answer_text,
                    correct_answer=question.correct_answer,
                    score=attempt.score,
                    feedback=attempt.feedback,
                    source_material_title=material.title if material else None,
                    created_at=attempt.created_at,
                )
            )

        return AttemptHistoryResponse(attempts=items, count=len(items))
