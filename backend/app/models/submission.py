from datetime import datetime, timezone
from enum import Enum
from typing import Optional, List
from sqlmodel import Field, SQLModel, Column
from sqlalchemy import JSON

class FeedbackCriterion(str, Enum):
    ARGUMENT = "argument"
    STRUCTURE = "structure"
    EVIDENCE = "evidence"
    CLARITY = "clarity"

class AssignmentSubmission(SQLModel, table=True):
    __tablename__ = "assignment_submissions"
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="users.id", index=True)
    course_id: int = Field(foreign_key="courses.id", index=True)
    file_url: Optional[str] = None
    text_content: Optional[str] = None
    title: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AssignmentFeedback(SQLModel, table=True):
    __tablename__ = "assignment_feedback"
    id: Optional[int] = Field(default=None, primary_key=True)
    submission_id: int = Field(foreign_key="assignment_submissions.id", unique=True)
    overall_score: float
    overall_grade: Optional[str] = None
    overall_comments: str
    strengths: Optional[List[str]] = Field(default=None, sa_column=Column(JSON))
    improvements: Optional[List[str]] = Field(default=None, sa_column=Column(JSON))
    next_steps: Optional[List[str]] = Field(default=None, sa_column=Column(JSON))
    highlights: Optional[List[dict]] = Field(default=None, sa_column=Column(JSON))

class FeedbackCriteriaScore(SQLModel, table=True):
    __tablename__ = "feedback_criteria_scores"
    id: Optional[int] = Field(default=None, primary_key=True)
    feedback_id: int = Field(foreign_key="assignment_feedback.id", index=True)
    criterion: FeedbackCriterion
    score: float
    comments: str
    suggestions: Optional[str] = None
