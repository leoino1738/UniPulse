from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlmodel import Session

from models.content import CourseMaterial, MaterialType, ProcessingStatus
from models.course import Course
from models.user import User


def _create_authenticated_user(client: TestClient, db_session: Session) -> User:
    """Register a user and set the access cookie on the client."""
    response = client.post(
        "/api/auth/register",
        json={
            "email": "student@uni.edu.au",
            "password": "securepassword",
            "name": "Test Student",
            "university": "UNSW",
        },
    )
    client.cookies.set("access_token", response.cookies["access_token"])
    user = db_session.query(User).first()
    return user


def _create_course(db_session: Session, owner_id: int) -> Course:
    course = Course(
        name="Test Course",
        code="TEST101",
        university="UNSW",
        semester="2026-T1",
        owner_id=owner_id,
    )
    db_session.add(course)
    db_session.commit()
    db_session.refresh(course)
    return course


def _create_material(
    db_session: Session,
    course_id: int,
    title: str = "lecture.pdf",
    status: ProcessingStatus = ProcessingStatus.PENDING,
    material_type: MaterialType = MaterialType.PDF,
) -> CourseMaterial:
    material = CourseMaterial(
        course_id=course_id,
        title=title,
        type=material_type,
        file_url=f"https://spaces.example.com/materials/{course_id}/{title}",
        processing_status=status,
    )
    db_session.add(material)
    db_session.commit()
    db_session.refresh(material)
    return material


# ── GET /api/content/{material_id}/status ──


def test_get_status_returns_file_type_and_timestamps(
    client: TestClient, db_session: Session
):
    user = _create_authenticated_user(client, db_session)
    course = _create_course(db_session, user.id)
    material = _create_material(db_session, course.id)

    response = client.get(f"/api/content/{material.id}/status")
    assert response.status_code == 200

    data = response.json()
    assert data["id"] == material.id
    assert data["processing_status"] == "pending"
    assert data["file_type"] == "pdf"
    assert "created_at" in data
    assert "updated_at" in data


def test_get_status_not_found(client: TestClient, db_session: Session):
    _create_authenticated_user(client, db_session)
    response = client.get("/api/content/9999/status")
    assert response.status_code == 404


def test_get_status_shows_error_message(client: TestClient, db_session: Session):
    user = _create_authenticated_user(client, db_session)
    course = _create_course(db_session, user.id)
    material = _create_material(
        db_session, course.id, status=ProcessingStatus.FAILED
    )
    material.error_message = "Corrupted PDF"
    db_session.add(material)
    db_session.commit()

    response = client.get(f"/api/content/{material.id}/status")
    data = response.json()
    assert data["processing_status"] == "failed"
    assert data["error_message"] == "Corrupted PDF"


# ── GET /api/content/course/{course_id} ──


def test_get_course_materials(client: TestClient, db_session: Session):
    user = _create_authenticated_user(client, db_session)
    course = _create_course(db_session, user.id)
    _create_material(db_session, course.id, title="a.pdf")
    _create_material(
        db_session,
        course.id,
        title="b.pptx",
        material_type=MaterialType.SLIDES,
        status=ProcessingStatus.COMPLETED,
    )

    response = client.get(f"/api/content/course/{course.id}")
    assert response.status_code == 200

    data = response.json()
    assert len(data) == 2
    titles = {m["title"] for m in data}
    assert titles == {"a.pdf", "b.pptx"}
    assert any(m["file_type"] == "slides" for m in data)


def test_get_course_materials_empty(client: TestClient, db_session: Session):
    user = _create_authenticated_user(client, db_session)
    course = _create_course(db_session, user.id)

    response = client.get(f"/api/content/course/{course.id}")
    assert response.status_code == 200
    assert response.json() == []


def test_get_course_materials_unauthenticated(client: TestClient):
    response = client.get("/api/content/course/1")
    assert response.status_code == 401
