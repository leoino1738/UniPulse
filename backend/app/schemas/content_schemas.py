import json
from datetime import datetime
from typing import Any
from pydantic import BaseModel, field_validator
from models.content import MaterialType, ProcessingStatus


class MaterialUploadResponse(BaseModel):
    id: int
    title: str
    type: MaterialType
    processing_status: ProcessingStatus
    file_url: str


class MaterialStatusResponse(BaseModel):
    id: int
    title: str
    processing_status: ProcessingStatus
    file_type: MaterialType
    created_at: datetime
    updated_at: datetime
    error_message: str | None


class CourseMaterialsResponse(BaseModel):
    id: int
    title: str
    processing_status: ProcessingStatus
    file_type: MaterialType
    created_at: datetime
    updated_at: datetime
    error_message: str | None


class SummaryResponse(BaseModel):
    material_id: int
    content: str
    key_concepts: list[str] | None

    @field_validator("key_concepts", mode="before")
    @classmethod
    def parse_key_concepts(cls, v: Any) -> list[str] | None:
        if v is None:
            return None
        if isinstance(v, list):
            return v
        if isinstance(v, str):
            try:
                parsed = json.loads(v)
                return parsed if isinstance(parsed, list) else None
            except (json.JSONDecodeError, ValueError):
                return None
        return None


class TopicResponse(BaseModel):
    id: int
    title: str
    start_time: float
    end_time: float
    summary: str | None = None


class TranscriptSegmentResponse(BaseModel):
    index: int
    start_time: float
    end_time: float
    text: str


class TranscriptResponse(BaseModel):
    transcript_id: int
    content: str
    language: str
    segments: list[TranscriptSegmentResponse]
