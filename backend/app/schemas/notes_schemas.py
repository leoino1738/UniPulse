import json
from datetime import datetime
from typing import Any, List, Optional

from pydantic import BaseModel, field_validator


class NotesGenerateRequest(BaseModel):
    course_id: int
    material_id: int


class NoteSectionResponse(BaseModel):
    heading: str
    summary: str
    key_terms: List[str]


class NotesResponse(BaseModel):
    material_id: int
    material_title: str
    sections: List[NoteSectionResponse]
    key_concepts: List[str]
    user_content: Optional[str] = None

    @field_validator("sections", mode="before")
    @classmethod
    def parse_sections(cls, v: Any) -> List[dict]:
        if isinstance(v, str):
            try:
                return json.loads(v)
            except (json.JSONDecodeError, ValueError):
                return []
        return v

    @field_validator("key_concepts", mode="before")
    @classmethod
    def parse_key_concepts(cls, v: Any) -> List[str]:
        if isinstance(v, str):
            try:
                parsed = json.loads(v)
                return parsed if isinstance(parsed, list) else []
            except (json.JSONDecodeError, ValueError):
                return []
        return v if v is not None else []


class NotesPatchRequest(BaseModel):
    user_content: str  # raw HTML from the editor


class CourseNotesListItem(BaseModel):
    material_id: int
    material_title: str
    key_concepts: List[str]
    section_count: int
    unit_id: Optional[int] = None
    unit_name: Optional[str] = None

    @field_validator("key_concepts", mode="before")
    @classmethod
    def parse_key_concepts(cls, v: Any) -> List[str]:
        if isinstance(v, str):
            try:
                parsed = json.loads(v)
                return parsed if isinstance(parsed, list) else []
            except (json.JSONDecodeError, ValueError):
                return []
        return v if v is not None else []


class CourseNotesUnitGroup(BaseModel):
    """Notes for a course grouped by course unit (M3-R6)."""

    unit_id: Optional[int] = None
    unit_name: str
    notes: List[CourseNotesListItem]


class AllNotesListItem(BaseModel):
    material_id: int
    material_title: str
    course_id: int
    course_code: str
    course_name: str
    key_concepts: List[str]
    section_count: int
    has_user_edits: bool
    updated_at: Optional[datetime] = None
    unit_id: Optional[int] = None
    unit_name: Optional[str] = None

    @field_validator("key_concepts", mode="before")
    @classmethod
    def parse_key_concepts(cls, v: Any) -> List[str]:
        if isinstance(v, str):
            try:
                parsed = json.loads(v)
                return parsed if isinstance(parsed, list) else []
            except (json.JSONDecodeError, ValueError):
                return []
        return v if v is not None else []
