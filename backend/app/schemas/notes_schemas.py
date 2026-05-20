import json
from typing import Any, List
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


class CourseNotesListItem(BaseModel):
    material_id: int
    material_title: str
    key_concepts: List[str]
    section_count: int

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
