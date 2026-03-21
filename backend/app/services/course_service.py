from fastapi import HTTPException
from sqlmodel import Session, select

from models.course import Course, CourseUnit
from schemas.course_schemas import CourseCreateRequest, CourseUnitCreateRequest


class CourseService:
    def __init__(self, db: Session):
        self.db = db

    def create_course(self, request: CourseCreateRequest, owner_id: int) -> Course:
        course = Course(**request.model_dump(), owner_id=owner_id)
        self.db.add(course)
        self.db.commit()
        self.db.refresh(course)
        return course

    def list_courses(self, user_id: int) -> list[Course]:
        return self.db.exec(select(Course).where(Course.owner_id == user_id)).all()

    def get_course(self, course_id: int, user_id: int) -> Course:
        course = self.db.get(Course, course_id)
        if not course or course.owner_id != user_id:
            raise HTTPException(status_code=404, detail="Course not found")
        return course

    def create_unit(
        self, course_id: int, request: CourseUnitCreateRequest, user_id: int
    ) -> CourseUnit:
        self.get_course(course_id, user_id)  # ownership check
        unit = CourseUnit(**request.model_dump(), course_id=course_id)
        self.db.add(unit)
        self.db.commit()
        self.db.refresh(unit)
        return unit
