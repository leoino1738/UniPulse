from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field

from models.exam import ExamSectionQuestionType


class ExamSectionRequest(BaseModel):
    name: str
    instructions: str = ""
    question_type: ExamSectionQuestionType = ExamSectionQuestionType.MC
    marks: int = Field(default=1, ge=1)
    question_count: int = Field(default=10, ge=1)
    weight: float = Field(default=0.0, ge=0.0, le=100.0)
    topic_ids: list[int] = []


class ExamConfigRequest(BaseModel):
    course_id: int
    name: str
    total_marks: int = Field(default=100, ge=1)
    duration_minutes: int = Field(default=120, ge=1)
    difficulty_mix: dict = {"easy": 0.3, "medium": 0.5, "hard": 0.2}
    sections: list[ExamSectionRequest] = []


class ExamSectionResponse(BaseModel):
    id: int
    exam_config_id: int
    name: str
    instructions: str
    question_type: ExamSectionQuestionType
    marks: int
    question_count: int
    weight: float
    order: int


class ExamConfigResponse(BaseModel):
    id: int
    course_id: int
    name: str
    total_marks: int
    duration_minutes: int
    status: str
    created_at: datetime


class ExamConfigDetailResponse(ExamConfigResponse):
    difficulty_mix: dict
    sections: list[ExamSectionResponse]
    paper: Optional[dict] = None
