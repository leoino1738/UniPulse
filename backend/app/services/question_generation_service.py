from __future__ import annotations

import json
import logging
from typing import Any

from pydantic import ValidationError
from sqlmodel import Session, select

from models.question import Difficulty, GeneratedQuestion, QuestionType
from schemas.question_schemas import QuestionGenerationRequest
from services.ai.question_generator import AIQuestion, generate_questions

logger = logging.getLogger(__name__)


class QuestionGenerationService:
    def __init__(self, db: Session) -> None:
        self.db = db

    
    # Public API
    

    def generate(
        self,
        request: QuestionGenerationRequest,
    ) -> tuple[list[GeneratedQuestion], dict[str, Any]]:
        #  fetch source material
        material = self._fetch_material(request.source_material_id, request.course_id)

        content = self._get_content(request.source_material_id, material)

        #call AI layer
        ai_questions: list[AIQuestion] = generate_questions(
            content=content,
            count=request.count,
            difficulty=request.difficulty,
            question_types=request.question_types,
            material_id=request.source_material_id,
        )

        # map and validate each AIQuestion to generatedquestion row
        valid_rows: list[GeneratedQuestion] = []
        discarded = 0

        for ai_q in ai_questions:
            row = self._map_to_row(ai_q, request)
            if row is None:
                discarded += 1
                continue
            self.db.add(row)
            valid_rows.append(row)

        # persistance
        self.db.commit()
        for row in valid_rows:
            self.db.refresh(row)

        stats = {
            "requested": request.count,
            "generated": len(valid_rows),
            "discarded": discarded,
        }

        logger.info(
            "QuestionGenerationService: course=%d material=%d requested=%d generated=%d discarded=%d",
            request.course_id,
            request.source_material_id,
            stats["requested"],
            stats["generated"],
            stats["discarded"],
        )

        return valid_rows, stats

    def list_for_course(
        self,
        course_id: int,
        *,
        unit: str | None = None,
        difficulty: str | None = None,
        question_type: str | None = None,
        source_material_id: int | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[GeneratedQuestion], int]:
        """
        Paginated, filterable question list for a course.

        Returns:
            (questions, total_count)
        """
        query = select(GeneratedQuestion).where(GeneratedQuestion.course_id == course_id)

        if unit is not None:
            query = query.where(GeneratedQuestion.unit == unit)
        if difficulty is not None:
            query = query.where(GeneratedQuestion.difficulty == difficulty)
        if question_type is not None:
            query = query.where(GeneratedQuestion.question_type == question_type)
        if source_material_id is not None:
            query = query.where(GeneratedQuestion.source_material_id == source_material_id)

        total: int = len(self.db.exec(query).all())

        paginated = self.db.exec(
            query.order_by(GeneratedQuestion.created_at.desc()).offset(offset).limit(limit)
        ).all()

        return list(paginated), total

    # Private helpers

    def _get_content(self, material_id: int, material) -> str:
        """Return content for the AI: prefer DB chunks, fall back to extracted_text."""
        from models.content import Chunk

        chunks = self.db.exec(
            select(Chunk)
            .where(Chunk.material_id == material_id)
            .order_by(Chunk.order_index)
        ).all()
        if chunks:
            return "\n\n".join(c.content for c in chunks)[:8000]
        return (material.extracted_text or "")[:8000]

    def _fetch_material(self, source_material_id: int, course_id: int):
        """
        Retrieve the CourseMaterial row.  Raises ValueError if not found
        or if it doesn't belong to the given course.
        """
        from models.content import CourseMaterial  # local import to avoid circular deps

        material = self.db.get(CourseMaterial, source_material_id)
        if material is None:
            raise ValueError(f"Source material {source_material_id} not found.")
        if material.course_id != course_id:
            raise ValueError(
                f"Source material {source_material_id} does not belong to course {course_id}."
            )
        return material

    def _map_to_row(
        self,
        ai_q: AIQuestion,
        request: QuestionGenerationRequest,
    ) -> GeneratedQuestion | None:
        # validate question_type is a recognised enum value
        try:
            q_type = QuestionType(ai_q.question_type)
        except ValueError:
            logger.warning("Discarding question with unknown type: %s", ai_q.question_type)
            return None

        # validate difficulty
        try:
            difficulty = Difficulty(ai_q.difficulty)
        except ValueError:
            logger.warning("Discarding question with unknown difficulty: %s", ai_q.difficulty)
            return None

        # mcq must have options
        if q_type == QuestionType.MULTIPLE_CHOICE and not ai_q.options:
            logger.warning("Discarding MC question with no options: %s", ai_q.question_text[:60])
            return None

        # Encode options list to JSON string
        options_json: str | None = None
        if ai_q.options:
            options_json = json.dumps(ai_q.options)

        return GeneratedQuestion(
            course_id=request.course_id,
            source_material_id=request.source_material_id,
            question_text=ai_q.question_text,
            question_type=q_type,
            correct_answer=ai_q.correct_answer,
            explanation=ai_q.explanation,
            options=options_json,
            difficulty=difficulty,
            # unit is not returned by the AI layer currently;
            # set to None extend generate_questions to return if needed
            unit=None,
        )