from datetime import datetime, timezone
from typing import Optional

from sqlmodel import Field, SQLModel


class TutorChatSession(SQLModel, table=True):
    __tablename__ = "tutor_chat_sessions"

    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", index=True)
    course_id: int = Field(foreign_key="courses.id", index=True)
    title: str = Field(default="New chat")
    style: str = Field(default="helpful")
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    last_message_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc), index=True
    )


class TutorChatMessage(SQLModel, table=True):
    __tablename__ = "tutor_chat_messages"

    id: Optional[int] = Field(default=None, primary_key=True)
    session_id: int = Field(foreign_key="tutor_chat_sessions.id", index=True)
    role: str
    content: str
    sources_json: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
