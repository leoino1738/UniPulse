from __future__ import annotations

import json
import logging
from typing import Any

from sqlmodel import Session, select

from models.content import Chunk
from models.question import Difficulty, GeneratedQuestion, QuestionType
from schemas.question_schemas import QuestionGenerationRequest
from services.ai.question_generator import AIQuestion, generate_questions

# Spec M2-R3: generate 3–5 questions per section (chunk).
MIN_PER_SECTION = 3
MAX_PER_SECTION = 5
# Bound AI calls for very large decks.
MAX_SECTIONS = 20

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

        # Generate per section (chunk) so each question can be attributed back to
        # the slide/page it came from.
        # Distribute requested count across available chunks
        # Will recalculate per_section after we know chunk count
        per_section = request.count

        chunks = self.db.exec(
            select(Chunk)
            .where(Chunk.material_id == request.source_material_id)
            .order_by(Chunk.order_index)
        ).all()
        sections = list(chunks[:MAX_SECTIONS])
        if sections:
            per_section = max(MIN_PER_SECTION, -(-request.count // len(sections)))  # ceil division

        valid_rows: list[GeneratedQuestion] = []
        discarded = 0
        requested = 0

        if sections:
            for chunk in sections:
                if len(valid_rows) >= request.count:
                    break
                ai_questions: list[AIQuestion] = generate_questions(
                    content=chunk.content,
                    count=per_section,
                    difficulty=request.difficulty,
                    question_types=request.question_types,
                    material_id=request.source_material_id,
                    chunk_id=chunk.id,
                )
                requested += per_section
                for ai_q in ai_questions:
                    if len(valid_rows) >= request.count:
                        break
                    row = self._map_to_row(
                        ai_q,
                        request,
                        chunk_id=chunk.id,
                        source_slide_numbers=chunk.source_slide_numbers,
                    )
                    if row is None:
                        discarded += 1
                        continue
                    self.db.add(row)
                    valid_rows.append(row)
        else:
            # Fallback: no chunks (legacy material or audio transcript without
            # chunking) — generate from the whole text, no slide attribution.
            ai_questions = generate_questions(
                content=(material.extracted_text or "")[:6000],
                count=request.count,
                difficulty=request.difficulty,
                question_types=request.question_types,
                material_id=request.source_material_id,
            )
            requested += request.count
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
            "requested": requested,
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
        query = select(GeneratedQuestion).where(
            GeneratedQuestion.course_id == course_id
        )

        if unit is not None:
            query = query.where(GeneratedQuestion.unit == unit)
        if difficulty is not None:
            query = query.where(GeneratedQuestion.difficulty == difficulty)
        if question_type is not None:
            query = query.where(GeneratedQuestion.question_type == question_type)
        if source_material_id is not None:
            query = query.where(
                GeneratedQuestion.source_material_id == source_material_id
            )

        total: int = len(self.db.exec(query).all())

        paginated = self.db.exec(
            query.order_by(GeneratedQuestion.created_at.desc())
            .offset(offset)
            .limit(limit)
        ).all()

        return list(paginated), total

    # Private helpers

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
        chunk_id: int | None = None,
        source_slide_numbers: str | None = None,
    ) -> GeneratedQuestion | None:
        # validate question_type is a recognised enum value
        try:
            q_type = QuestionType(ai_q.question_type)
        except ValueError:
            logger.warning(
                "Discarding question with unknown type: %s", ai_q.question_type
            )
            return None

        # validate difficulty
        try:
            difficulty = Difficulty(ai_q.difficulty)
        except ValueError:
            logger.warning(
                "Discarding question with unknown difficulty: %s", ai_q.difficulty
            )
            return None

        # mcq must have options
        if q_type == QuestionType.MULTIPLE_CHOICE and not ai_q.options:
            logger.warning(
                "Discarding MC question with no options: %s", ai_q.question_text[:60]
            )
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
            chunk_id=chunk_id,
            source_slide_numbers=source_slide_numbers,
        )
