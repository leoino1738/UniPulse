from typing import Literal

from pydantic import BaseModel


class QuestionGenerationRequest(BaseModel):
    course_id: int
    unit_id: int | None = None
    count: int = 10
    difficulty: Literal["easy", "medium", "hard"] = "medium"


class GeneratedQuestionResponse(BaseModel):
    id: int
    question_text: str
    question_type: str
    difficulty: str
    options: list[str] | None       # MC only
    source_material_title: str


class QuestionGenerationResponse(BaseModel):
    questions: list[GeneratedQuestionResponse]
    count: int


class AttemptRequest(BaseModel):
    question_id: int
    answer_text: str


class AttemptResponse(BaseModel):
    id: int
    score: float | None
    feedback: str | None
    correct_answer: str
    explanation: str | None
