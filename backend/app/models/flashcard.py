from datetime import datetime, timezone
from typing import Optional
from sqlmodel import Field, SQLModel, Column
from sqlalchemy import JSON


class FlashcardSet(SQLModel, table=True):
    __tablename__ = "flashcard_sets"
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", index=True)
    course_id: int = Field(foreign_key="courses.id", index=True)
    material_id: Optional[int] = Field(default=None, foreign_key="course_materials.id")
    title: str
    cards: str = '[]'  # JSON array of {front, back}
    card_count: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
