"""Tests for chunk-driven question generation + slide attribution (WS3, M2-R3/M2-R5)."""

import json
from unittest.mock import patch

from sqlmodel import Session

from models.content import Chunk, CourseMaterial, MaterialType, ProcessingStatus
from models.course import Course
from schemas.question_schemas import (
    GeneratedQuestionResponse,
    QuestionGenerationRequest,
)
from services.ai.question_generator import AIQuestion
from services.question_generation_service import QuestionGenerationService


def _aiq(text: str = "What is X?") -> AIQuestion:
    return AIQuestion(
        question_text=text,
        question_type="short_answer",
        difficulty="medium",
        options=[],
        correct_answer="A",
        explanation="Because.",
    )


def _material(db: Session, with_chunks: bool = True) -> CourseMaterial:
    course = Course(name="C", code="C1", university="U", semester="S1", owner_id=1)
    db.add(course)
    db.commit()
    db.refresh(course)
    material = CourseMaterial(
        course_id=course.id,
        title="deck.pptx",
        type=MaterialType.SLIDES,
        file_url="https://s/x.pptx",
        processing_status=ProcessingStatus.COMPLETED,
        extracted_text="Whole deck text",
    )
    db.add(material)
    db.commit()
    db.refresh(material)
    if with_chunks:
        db.add(
            Chunk(
                material_id=material.id,
                order_index=0,
                title="Slide 1",
                content="Intro to X",
                source_slide_numbers="[1]",
            )
        )
        db.add(
            Chunk(
                material_id=material.id,
                order_index=1,
                title="Slide 2",
                content="More on X",
                source_slide_numbers="[2, 3]",
            )
        )
        db.commit()
    return material


def _request(material: CourseMaterial, count: int = 5) -> QuestionGenerationRequest:
    return QuestionGenerationRequest(
        course_id=material.course_id,
        source_material_id=material.id,
        count=count,
        difficulty="medium",
        question_types=["short_answer"],
    )


def test_generates_per_chunk_with_slide_attribution(db_session: Session):
    material = _material(db_session, with_chunks=True)

    with patch(
        "services.question_generation_service.generate_questions",
        return_value=[_aiq(), _aiq(), _aiq()],
    ) as mock_gen:
        rows, stats = QuestionGenerationService(db_session).generate(
            _request(material, count=5)
        )

    # Output is capped at the requested count (5): chunk 1 yields 3, chunk 2
    # adds 2 more before the cap is hit.
    assert len(rows) == 5
    assert stats["generated"] == 5

    # The requested count is now distributed across chunks (ceil), floored at the
    # 3-question minimum: count=5 over 2 chunks → ceil(5/2) = 3 per section.
    for call in mock_gen.call_args_list:
        assert call.kwargs["count"] == 3
        assert call.kwargs["chunk_id"] is not None

    # Every question is attributed to slide numbers from its chunk.
    slide_sets = sorted(json.loads(r.source_slide_numbers) for r in rows)
    assert [1] in slide_sets
    assert [2, 3] in slide_sets
    assert all(r.chunk_id is not None for r in rows)


def test_per_section_count_clamped_to_3_5(db_session: Session):
    material = _material(db_session, with_chunks=True)

    with patch(
        "services.question_generation_service.generate_questions",
        return_value=[_aiq()],
    ) as mock_gen:
        # count=10 should clamp down to 5 per section.
        QuestionGenerationService(db_session).generate(_request(material, count=10))
        assert mock_gen.call_args_list[0].kwargs["count"] == 5

    with patch(
        "services.question_generation_service.generate_questions",
        return_value=[_aiq()],
    ) as mock_gen2:
        # count=1 should clamp up to 3 per section.
        QuestionGenerationService(db_session).generate(_request(material, count=1))
        assert mock_gen2.call_args_list[0].kwargs["count"] == 3


def test_fallback_without_chunks_has_no_slide_numbers(db_session: Session):
    material = _material(db_session, with_chunks=False)

    with patch(
        "services.question_generation_service.generate_questions",
        return_value=[_aiq(), _aiq(), _aiq()],
    ) as mock_gen:
        rows, _ = QuestionGenerationService(db_session).generate(_request(material))

    assert len(rows) == 3
    assert all(r.source_slide_numbers is None for r in rows)
    assert all(r.chunk_id is None for r in rows)
    # Fallback path passes no chunk_id.
    assert mock_gen.call_args_list[0].kwargs.get("chunk_id") is None


def test_response_schema_surfaces_slide_numbers(db_session: Session):
    material = _material(db_session, with_chunks=True)
    with patch(
        "services.question_generation_service.generate_questions",
        return_value=[_aiq()],
    ):
        rows, _ = QuestionGenerationService(db_session).generate(_request(material))

    resp = GeneratedQuestionResponse.from_orm_with_material(rows[0], material.title)
    assert resp.source_slide_numbers in ([1], [2, 3])
