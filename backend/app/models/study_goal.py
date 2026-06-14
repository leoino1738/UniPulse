from datetime import datetime, timezone
from typing import Optional
from sqlmodel import Field, SQLModel


class StudyGoal(SQLModel, table=True):
    __tablename__ = "study_goals"

    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", index=True)
    course_id: Optional[int] = Field(default=None, foreign_key="courses.id")
    text: str
    done: bool = Field(default=False)
    week_start: str  # ISO date string e.g. "2026-05-12" — Monday of the week
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
