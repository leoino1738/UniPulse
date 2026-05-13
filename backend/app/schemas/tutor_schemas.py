from typing import Literal

from pydantic import BaseModel, Field


TutorStyle = Literal["helpful", "direct", "genz", "socratic"]


class TutorMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class TutorChatRequest(BaseModel):
    course_id: int
    message: str
    style: TutorStyle = "helpful"
    history: list[TutorMessage] = Field(default_factory=list)


class TutorSource(BaseModel):
    material_id: int
    title: str
    file_type: str
    excerpt: str | None = None


class TutorChatResponse(BaseModel):
    course_id: int
    course_code: str
    course_name: str
    style: TutorStyle
    answer: str
    sources: list[TutorSource]
    suggested_prompts: list[str]
    used_course_context: bool
