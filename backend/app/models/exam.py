from datetime import datetime, timezone
from enum import Enum
from typing import Optional
from sqlmodel import Field, SQLModel


class ExamSectionQuestionType(str, Enum):
    MC = "MC"
    SHORT_ANSWER = "SHORT_ANSWER"
    ESSAY = "ESSAY"


class ExamConfig(SQLModel, table=True):
    __tablename__ = "exam_configs"

    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", index=True)
    course_id: int = Field(foreign_key="courses.id", index=True)
    name: str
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
    name: str
    instructions: str = ""
    question_type: ExamSectionQuestionType = ExamSectionQuestionType.MC
    marks: int = 1
    question_count: int = 10
    weight: float = 0.0  # percentage weight of this section in the overall exam
    source_topic_ids: str = '[]'
    order: int = 0
    questions: str = '[]'


class GeneratedExamPaper(SQLModel, table=True):
    __tablename__ = "generated_exam_papers"

    id: Optional[int] = Field(default=None, primary_key=True)
    exam_config_id: int = Field(foreign_key="exam_configs.id", index=True)
    paper_number: int = 1
    questions: str = '[]'   # JSON array of question objects
    model_answers: str = '{}'  # JSON map of question_id → answer
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class SubmissionStatus(str, Enum):
    SUBMITTED = "submitted"
    MARKED = "marked"
    FAILED = "failed"


class ExamSubmission(SQLModel, table=True):
    __tablename__ = "exam_submissions"

    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", index=True)
    paper_id: int = Field(foreign_key="generated_exam_papers.id", index=True)
    answers: str = '{}'  # JSON: { "<section_id>": { "<question_id>": "answer_text" } }
    submitted_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    status: SubmissionStatus = SubmissionStatus.SUBMITTED
    score: Optional[int] = None
    marking_result: Optional[str] = None  # JSON — filled by marker
    marked_at: Optional[datetime] = None
