import json
from datetime import datetime
from typing import Annotated, Literal, Optional

from pydantic import BaseModel, Field


class QuestionGenerationRequest(BaseModel):
    course_id: int
    source_material_id: int
    count: int = 10
    difficulty: Literal["easy", "medium", "hard"] = "medium"
    question_types: list[str] = ["multiple_choice", "short_answer"]


class GeneratedQuestionResponse(BaseModel):
    id: int
    question_text: str
    question_type: str
    difficulty: str
    options: list[str] | None  # MC only
    correct_answer: str
    explanation: str | None
    source_material_title: str
    unit: str | None
    source_slide_numbers: list[int] | None = (
        None  # slides/pages this question came from
    )

    @classmethod
    def from_orm_with_material(
        cls,
        question,  # GeneratedQuestion ORM row
        source_material_title: str,
    ) -> "GeneratedQuestionResponse":
        options: list[str] | None = None
        if question.options:
            try:
                options = json.loads(question.options)
            except (ValueError, TypeError):
                options = None

        slide_numbers: list[int] | None = None
        raw_slides = getattr(question, "source_slide_numbers", None)
        if raw_slides:
            try:
                parsed = json.loads(raw_slides)
                if isinstance(parsed, list):
                    slide_numbers = [int(n) for n in parsed]
            except (ValueError, TypeError):
                slide_numbers = None

        return cls(
            id=question.id,
            question_text=question.question_text,
            question_type=question.question_type,
            difficulty=question.difficulty,
            options=options,
            correct_answer=question.correct_answer,
            explanation=question.explanation,
            source_material_title=source_material_title,
            unit=question.unit,
            source_slide_numbers=slide_numbers,
        )


class QuestionGenerationResponse(BaseModel):
    questions: list[GeneratedQuestionResponse]
    count: int
    discarded: int = 0  # failed validation


class QuestionFilterParams(BaseModel):
    unit: str | None = None
    difficulty: Literal["easy", "medium", "hard"] | None = None
    question_type: Literal["multiple_choice", "short_answer", "essay"] | None = None
    source_material_id: int | None = None
    limit: Annotated[int, Field(ge=1, le=200)] = 50
    offset: Annotated[int, Field(ge=0)] = 0


class PaginatedQuestionsResponse(BaseModel):
    items: list[GeneratedQuestionResponse]
    total: int
    limit: int
    offset: int


class AttemptRequest(BaseModel):
    question_id: int
    answer_text: str


class AttemptResponse(BaseModel):
    id: int
    score: float | None
    feedback: str | None
    correct_answer: str
    explanation: str | None


class AttemptHistoryItem(BaseModel):
    attempt_id: int
    question_id: int
    question_text: str
    question_type: str
    answer_text: str
    correct_answer: Optional[str] = None
    score: Optional[float] = None
    feedback: Optional[str] = None
    source_material_title: Optional[str] = None
    created_at: datetime


class AttemptHistoryResponse(BaseModel):
    attempts: list[AttemptHistoryItem]
    count: int
