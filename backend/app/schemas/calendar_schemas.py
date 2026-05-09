from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class CalendarEventCreate(BaseModel):
    title: str
    event_type: str
    date: datetime
    end_date: Optional[datetime] = None
    all_day: bool = False
    course_id: Optional[int] = None
    notes: Optional[str] = None


class CalendarEventResponse(BaseModel):
    id: int
    user_id: int
    course_id: Optional[int]
    title: str
    event_type: str
    date: datetime
    end_date: Optional[datetime]
    all_day: bool
    notes: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True