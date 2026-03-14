import pytest
from sqlmodel import Session

from schemas.course_schemas import CourseCreateRequest
from services.course_service import CourseService


def test_create_course(db_session: Session):
    service = CourseService(db_session)
    course = service.create_course(
        CourseCreateRequest(name="Algorithms", code="COMP3821", university="UNSW", semester="S1 2026"),
        owner_id=1,
    )
    assert course.id is not None
    assert course.code == "COMP3821"


def test_list_courses_only_own(db_session: Session):
    service = CourseService(db_session)
    service.create_course(CourseCreateRequest(name="A", code="A101", university="UNSW", semester="S1"), owner_id=1)
    service.create_course(CourseCreateRequest(name="B", code="B101", university="UNSW", semester="S1"), owner_id=2)
    courses = service.list_courses(user_id=1)
    assert len(courses) == 1
    assert courses[0].code == "A101"
