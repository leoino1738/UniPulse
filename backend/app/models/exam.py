from datetime import datetime, timezone
from typing import Optional
from sqlmodel import Field, SQLModel


class ExamConfig(SQLModel, table=True):
    __tablename__ = "exam_configs"

    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", index=True)
    course_id: int = Field(foreign_key="courses.id", index=True)
    title: str
    total_marks: int = 100
    duration_minutes: int = 120
    difficulty_mix: str = '{"easy": 0.3, "medium": 0.5, "hard": 0.2}'
    section_config: str = '[]'
    status: str = "draft"
    generated_paper: Optional[str] = None  # JSON — assembled paper
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ExamSection(SQLModel, table=True):
    __tablename__ = "exam_sections"

    id: Optional[int] = Field(default=None, primary_key=True)
    exam_config_id: int = Field(foreign_key="exam_configs.id", index=True)
    title: str
    instructions: str = ""
    question_type: str  # multiple_choice | short_answer | essay
    marks_per_question: int = 1
    question_count: int = 10
    source_topic_ids: str = '[]'
    order_index: int = 0
    questions: str = '[]'
