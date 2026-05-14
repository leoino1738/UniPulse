from enum import Enum
from typing import Optional, List

from sqlmodel import Field, SQLModel, Relationship
from .enrollment import Enrollment

class UserRole(str, Enum):
    STUDENT = "student"
    ADMIN = "admin"


class User(SQLModel, table=True):
    __tablename__ = "users"

    id: Optional[int] = Field(default=None, primary_key=True)
    email: str = Field(unique=True, index=True)
    password_hash: str
    name: str
    university: Optional[str] = None
    student_id: Optional[str] = None
    avatar_url: Optional[str] = None
    is_verified: bool = Field(default=False)
    role: UserRole = Field(default=UserRole.STUDENT)
    is_active: bool = Field(default=True)

    owned_courses: List["Course"] = Relationship(back_populates="owner")
    enrolled_courses: List["Course"] = Relationship(
        back_populates="students",
        link_model=Enrollment
    )