from datetime import datetime
from enum import Enum
from typing import Optional
from pydantic import BaseModel, field_validator


class CriterionEnum(str, Enum):
    ARGUMENT = "argument"
    STRUCTURE = "structure"
    EVIDENCE = "evidence"
    CLARITY = "clarity"


# ── Request schemas ───────────────────────────────────────────────────────────


class FeedbackSubmitRequest(BaseModel):
    course_id: int
    title: str
    text_content: Optional[str] = None
    rubric: Optional[str] = None
    # file is handled as UploadFile in the router


# ── Internal AI output schema ─────────────────────────────────────────────────


class AIHighlight(BaseModel):
    passage_text: str
    feedback: str
    suggested_rewrite: Optional[str] = None

    @field_validator("passage_text", "feedback")
    @classmethod
    def not_empty(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Field cannot be empty")
        return v.strip()


class AICriterionFeedback(BaseModel):
    criterion: CriterionEnum
    score: float
    comments: str
    suggestions: Optional[str] = None

    @field_validator("score")
    @classmethod
    def validate_score(cls, v: float) -> float:
        if not (1 <= v <= 10):
            raise ValueError(f"Score {v} must be between 1 and 10")
        return v


class AIFeedbackOutput(BaseModel):
    """Validates raw LLM output before saving to DB."""

    overall_score: float
    overall_grade: Optional[str] = None
    overall_comments: str
    criteria: list[AICriterionFeedback]
    strengths: list[str]
    improvements: list[str]
    next_steps: list[str]
    highlights: Optional[list[AIHighlight]] = None

    @field_validator("overall_score")
    @classmethod
    def validate_overall_score(cls, v: float) -> float:
        if not (1 <= v <= 10):
            raise ValueError(f"overall_score {v} must be between 1 and 10")
        return v

    @field_validator("criteria")
    @classmethod
    def validate_criteria(
        cls, v: list[AICriterionFeedback]
    ) -> list[AICriterionFeedback]:
        required = {
            CriterionEnum.ARGUMENT,
            CriterionEnum.STRUCTURE,
            CriterionEnum.EVIDENCE,
            CriterionEnum.CLARITY,
        }
        present = {c.criterion for c in v}
        missing = required - present
        if missing:
            raise ValueError(f"Missing required criteria: {missing}")
        return v

    @field_validator("strengths", "improvements", "next_steps")
    @classmethod
    def validate_lists(cls, v: list[str]) -> list[str]:
        if len(v) == 0:
            raise ValueError("Must have at least one item")
        return v


# ── Response schemas ──────────────────────────────────────────────────────────


class CriterionResponse(BaseModel):
    criterion: str
    score: float
    comments: str
    suggestions: Optional[str] = None


class HighlightResponse(BaseModel):
    passage_text: str
    feedback: str
    suggested_rewrite: Optional[str] = None


class FeedbackResponse(BaseModel):
    submission_id: int
    course_id: Optional[int] = None
    title: Optional[str] = None
    text_content: Optional[str] = None
    overall_score: float
    overall_grade: Optional[str] = None
    overall_comments: str
    strengths: list[str]
    improvements: list[str]
    next_steps: list[str]
    criteria: list[CriterionResponse]
    highlights: list[HighlightResponse]


class FeedbackHistoryItem(BaseModel):
    submission_id: int
    course_id: int
    title: str
    overall_score: Optional[float] = None
    overall_grade: Optional[str] = None
    overall_comments: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class FeedbackHistoryResponse(BaseModel):
    submissions: list[FeedbackHistoryItem]
    count: int


class FeedbackAllItem(BaseModel):
    submission_id: int
    course_id: int
    title: str
    text_content: Optional[str] = None
    overall_score: Optional[float] = None
    overall_grade: Optional[str] = None
    overall_comments: Optional[str] = None
    strengths: list[str] = []
    improvements: list[str] = []
    next_steps: list[str] = []
    highlights: list[dict] = []
    created_at: Optional[str] = None
    criteria: list[CriterionResponse] = []
