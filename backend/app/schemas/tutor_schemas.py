from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


TutorStyle = Literal["helpful", "direct", "genz", "socratic"]


class TutorMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class TutorAttachment(BaseModel):
    file_name: str
    mime_type: str
    data_base64: str


class TutorChatRequest(BaseModel):
    course_id: int
    message: str
    style: TutorStyle = "helpful"
    history: list[TutorMessage] = Field(default_factory=list)
    session_id: int | None = None
    attachment: TutorAttachment | None = None


class TutorSource(BaseModel):
    material_id: int
    title: str
    file_type: str
    excerpt: str | None = None


class TutorSessionMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str
    sources: list[TutorSource] = Field(default_factory=list)
    created_at: datetime


class TutorSessionSummary(BaseModel):
    id: int
    course_id: int
    course_code: str
    course_name: str
    title: str
    style: TutorStyle
    created_at: datetime
    updated_at: datetime
    last_message_at: datetime
    message_count: int


class TutorSessionDetail(TutorSessionSummary):
    messages: list[TutorSessionMessage] = Field(default_factory=list)


class TutorCreateSessionRequest(BaseModel):
    course_id: int
    title: str | None = None
    style: TutorStyle = "helpful"


class TutorChatResponse(BaseModel):
    session_id: int
    session_title: str
    course_id: int
    course_code: str
    course_name: str
    style: TutorStyle
    answer: str
    sources: list[TutorSource]
    suggested_prompts: list[str]
    used_course_context: bool
