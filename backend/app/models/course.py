from typing import Optional

from sqlmodel import Field, SQLModel


class Course(SQLModel, table=True):
    __tablename__ = "courses"

    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    code: str = Field(index=True)
    university: str
    semester: str
    owner_id: int = Field(foreign_key="users.id", index=True)


class CourseUnit(SQLModel, table=True):
    __tablename__ = "course_units"

    id: Optional[int] = Field(default=None, primary_key=True)
    course_id: int = Field(foreign_key="courses.id", index=True)
    name: str
    order: int
    description: Optional[str] = None
