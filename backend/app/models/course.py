from typing import Optional, List

from sqlmodel import Field, SQLModel, Relationship
from .enrollment import Enrollment

class Course(SQLModel, table=True):
    __tablename__ = "courses"

    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    code: str = Field(index=True)
    university: str
    semester: str
    owner_id: int = Field(foreign_key="users.id", index=True)

    owner: Optional["User"] = Relationship(back_populates="owned_courses")
    units: List["CourseUnit"] = Relationship(back_populates="course")
    students: List["User"] = Relationship(
        back_populates="enrolled_courses",
        link_model=Enrollment
    )


class CourseUnit(SQLModel, table=True):
    __tablename__ = "course_units"

    id: Optional[int] = Field(default=None, primary_key=True)
    course_id: int = Field(foreign_key="courses.id", index=True)
    name: str
    order: int
    description: Optional[str] = None

    course: Optional["Course"] = Relationship(back_populates="units")
