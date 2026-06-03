from datetime import datetime, timezone
from enum import Enum
from typing import Optional

from sqlmodel import Field, SQLModel


class MaterialType(str, Enum):
    LECTURE_RECORDING = "lecture_recording"
    SLIDES = "slides"
    PDF = "pdf"
    DOCX = "docx"
    IMAGE = "image"
    TUTORIAL = "tutorial"
    WORKSHEET = "worksheet"


class ProcessingStatus(str, Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class CourseMaterial(SQLModel, table=True):
    __tablename__ = "course_materials"

    id: Optional[int] = Field(default=None, primary_key=True)
    course_id: int = Field(foreign_key="courses.id", index=True)
    unit_id: Optional[int] = Field(default=None, foreign_key="course_units.id")
    title: str
    type: MaterialType
    file_url: str
    file_size_bytes: Optional[int] = None
    processing_status: ProcessingStatus = Field(default=ProcessingStatus.PENDING)
    error_message: Optional[str] = None
    extracted_text: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Transcript(SQLModel, table=True):
    __tablename__ = "transcripts"

    id: Optional[int] = Field(default=None, primary_key=True)
    material_id: int = Field(foreign_key="course_materials.id", unique=True)
    content: str
    language: str = "en"


class TranscriptSegment(SQLModel, table=True):
    __tablename__ = "transcript_segments"

    id: Optional[int] = Field(default=None, primary_key=True)
    transcript_id: int = Field(foreign_key="transcripts.id", index=True)
    index: int  # ordering: 0, 1, 2, ...
    start_time: float  # seconds, e.g. 2.34
    end_time: float  # seconds, e.g. 8.91
    text: str  # "Today we cover neural networks..."


class Topic(SQLModel, table=True):
    __tablename__ = "topics"

    id: Optional[int] = Field(default=None, primary_key=True)
    material_id: int = Field(foreign_key="course_materials.id", index=True)
    title: str  # e.g. "Introduction to Backpropagation"
    start_time: float  # seconds
    end_time: float  # seconds
    summary: Optional[str] = None  # AI-generated summary of this topic


class Summary(SQLModel, table=True):
    __tablename__ = "summaries"

    id: Optional[int] = Field(default=None, primary_key=True)
    material_id: int = Field(foreign_key="course_materials.id", unique=True)
    content: str
    key_concepts: Optional[str] = None  # JSON list
    user_content: Optional[str] = None  # user-edited HTML; overrides content if set
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Chunk(SQLModel, table=True):
    __tablename__ = "chunks"

    id: Optional[int] = Field(default=None, primary_key=True)
    material_id: int = Field(foreign_key="course_materials.id", index=True)
    order_index: int
    title: str
    content: str
    source_slide_numbers: str  # JSON list, e.g. "[1, 2, 3]"


class StudyNote(SQLModel, table=True):
    """Structured study notes for a material (Module 3).

    Kept separate from ``Summary`` (the Module 1 lecture/executive summary) so the
    two features never overwrite each other's row.
    """

    __tablename__ = "study_notes"

    id: Optional[int] = Field(default=None, primary_key=True)
    material_id: int = Field(foreign_key="course_materials.id", unique=True)
    content: str  # JSON list of note sections
    key_concepts: Optional[str] = None  # JSON list
    user_content: Optional[str] = None  # user-edited HTML; overrides content if set
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
