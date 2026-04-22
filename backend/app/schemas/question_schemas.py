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
    options: list[str] | None  # MC only
    correct_answer: str
    explanation: str | None = None
    source_material_title: str


class QuestionGenerationResponse(BaseModel):
    questions: list[GeneratedQuestionResponse]
    count: int


class AIQuestionOutput(BaseModel):
    """Internal schema to validate raw LLM output before trusting it.

    Intentionally excludes id and source_material_title — those are
    assigned by the backend after the LLM call, not produced by the LLM.
    """

    question_text: str
    question_type: Literal["multiple_choice", "short_answer"]
    difficulty: Literal["easy", "medium", "hard"]
    options: list[str] | None = None
    correct_answer: str
    explanation: str | None = None


class AttemptRequest(BaseModel):
    question_id: int
    answer_text: str


class AttemptResponse(BaseModel):
    id: int
    score: float | None
    feedback: str | None
    correct_answer: str
    explanation: str | None
