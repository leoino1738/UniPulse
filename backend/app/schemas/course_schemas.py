from pydantic import BaseModel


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
