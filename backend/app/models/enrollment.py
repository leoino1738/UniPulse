from typing import Optional

from sqlmodel import SQLModel, Field


class Enrollment(SQLModel, table=True):
    __tablename__ = "enrollments"

    user_id: Optional[int] = Field(
        default=None,
        foreign_key="users.id",
        primary_key=True,
        index=True
    )
    course_id: Optional[int] = Field(
        default=None,
        foreign_key="courses.id",
        primary_key=True,
        index=True
    )