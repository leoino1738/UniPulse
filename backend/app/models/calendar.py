from datetime import datetime
from typing import Optional
import sqlmodel
from sqlmodel import Field, SQLModel


class CalendarEvent(SQLModel, table=True):
    __tablename__ = "calendar_events"

    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", nullable=False)
    course_id: Optional[int] = Field(default=None, foreign_key="courses.id")
    title: str
    event_type: str
    date: datetime
    end_date: Optional[datetime] = Field(default=None)
    all_day: bool = Field(default=False)
    notes: Optional[str] = Field(default=None)
    created_at: datetime = Field(default_factory=datetime.utcnow)