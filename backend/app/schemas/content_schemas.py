from datetime import datetime

from pydantic import BaseModel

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
