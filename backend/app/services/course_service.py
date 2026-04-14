from fastapi import HTTPException
from sqlmodel import Session, select

from models.content import CourseMaterial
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

    def get_course_detail(self, course_id: int, user_id: int) -> dict:
        course = self.get_course(course_id, user_id)

        units = self.db.exec(
            select(CourseUnit)
            .where(CourseUnit.course_id == course_id)
            .order_by(CourseUnit.order)
        ).all()

        all_materials = self.db.exec(
            select(CourseMaterial).where(CourseMaterial.course_id == course_id)
        ).all()

        def _material_dict(m: CourseMaterial) -> dict:
            return {
                "id": m.id,
                "title": m.title,
                "file_type": m.type,
                "processing_status": m.processing_status,
                "created_at": m.created_at,
            }

        materials_by_unit: dict[int, list] = {}
        for m in all_materials:
            if m.unit_id is not None:
                materials_by_unit.setdefault(m.unit_id, []).append(_material_dict(m))

        return {
            "id": course.id,
            "name": course.name,
            "code": course.code,
            "university": course.university,
            "semester": course.semester,
            "owner_id": course.owner_id,
            "units": [
                {
                    "id": u.id,
                    "name": u.name,
                    "order": u.order,
                    "description": u.description,
                    "materials": materials_by_unit.get(u.id, []),
                }
                for u in units
            ],
            "materials": [_material_dict(m) for m in all_materials],
        }

    def create_unit(
        self, course_id: int, request: CourseUnitCreateRequest, user_id: int
    ) -> CourseUnit:
        self.get_course(course_id, user_id)  # ownership check
        unit = CourseUnit(**request.model_dump(), course_id=course_id)
        self.db.add(unit)
        self.db.commit()
        self.db.refresh(unit)
        return unit
