from datetime import datetime, timezone
from enum import Enum
from typing import Optional

from sqlmodel import Field, SQLModel


class QuestionType(str, Enum):
    MULTIPLE_CHOICE = "multiple_choice"
    SHORT_ANSWER = "short_answer"
    ESSAY = "essay"


class Difficulty(str, Enum):
    EASY = "easy"
    MEDIUM = "medium"
    HARD = "hard"


class QuestionSet(SQLModel, table=True):
    __tablename__ = "question_sets"

    id: Optional[int] = Field(default=None, primary_key=True)
    course_id: int = Field(foreign_key="courses.id", index=True)
    title: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class GeneratedQuestion(SQLModel, table=True):
    __tablename__ = "generated_questions"

    id: Optional[int] = Field(default=None, primary_key=True)
    course_id: int = Field(foreign_key="courses.id", index=True)
    source_material_id: int = Field(foreign_key="course_materials.id")
    set_id: Optional[int] = Field(
        default=None, foreign_key="question_sets.id", index=True
    )
    question_text: str
    question_type: QuestionType
    correct_answer: str
    explanation: Optional[str] = None
    options: Optional[str] = None  # JSON list (MC only)
    difficulty: Difficulty = Field(default=Difficulty.MEDIUM)
    unit: Optional[str] = Field(default=None, index=True)  # unit name
    chunk_id: Optional[int] = Field(default=None, foreign_key="chunks.id")
    source_slide_numbers: Optional[str] = (
        None  # JSON list of slide/page numbers, e.g. "[1, 2]"
    )
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class UserAttempt(SQLModel, table=True):
    __tablename__ = "user_attempts"

    id: Optional[int] = Field(default=None, primary_key=True)
    question_id: int = Field(foreign_key="generated_questions.id", index=True)
    user_id: int = Field(foreign_key="users.id", index=True)
    answer_text: str
    score: Optional[float] = None
    feedback: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
