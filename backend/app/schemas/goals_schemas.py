from typing import Optional

from pydantic import BaseModel


class GoalCreate(BaseModel):
    text: str
    course_id: Optional[int] = None


class GoalUpdate(BaseModel):
    done: Optional[bool] = None
    text: Optional[str] = None
