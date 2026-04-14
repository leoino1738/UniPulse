from datetime import datetime

from pydantic import BaseModel

from models.content import MaterialType, ProcessingStatus


class CourseCreateRequest(BaseModel):
    name: str
    code: str
    university: str
    semester: str


class CourseResponse(BaseModel):
    id: int
    name: str
    code: str
    university: str
    semester: str
    owner_id: int


class CourseUnitCreateRequest(BaseModel):
    name: str
    order: int
    description: str | None = None


class CourseUnitResponse(BaseModel):
    id: int
    course_id: int
    name: str
    order: int
    description: str | None


class CourseMaterialSummary(BaseModel):
    id: int
    title: str
    file_type: MaterialType
    processing_status: ProcessingStatus
    created_at: datetime


class CourseUnitDetail(BaseModel):
    id: int
    name: str
    order: int
    description: str | None
    materials: list[CourseMaterialSummary]


class CourseDetailResponse(BaseModel):
    id: int
    name: str
    code: str
    university: str
    semester: str
    owner_id: int
    units: list[CourseUnitDetail]
    materials: list[CourseMaterialSummary]
