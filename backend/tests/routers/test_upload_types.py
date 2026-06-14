"""Upload allow-list tests for DOCX + image support (WS4, M3-R1)."""

from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlmodel import Session

from models.course import Course
from models.user import User


def _auth(client: TestClient, db_session: Session) -> User:
    resp = client.post(
        "/api/auth/register",
        json={
            "email": "upload_student@uni.edu.au",
            "password": "securepassword",
            "name": "Upload Student",
            "university": "RMIT",
        },
    )
    client.cookies.set("access_token", resp.cookies["access_token"])
    return db_session.query(User).first()


def _course(db_session: Session, owner_id: int) -> Course:
    course = Course(
        name="Upload Course",
        code="UP101",
        university="RMIT",
        semester="2026-T1",
        owner_id=owner_id,
    )
    db_session.add(course)
    db_session.commit()
    db_session.refresh(course)
    return course


def _upload(client: TestClient, course_id: int, filename: str, mime: str):
    with patch("workers.processing_worker.enqueue_processing"), patch(
        "services.storage_service.StorageService.upload_file",
        return_value=f"https://spaces.example.com/m/{course_id}/{filename}",
    ):
        return client.post(
            "/api/content/upload",
            data={"course_id": str(course_id), "title": filename},
            files={"file": (filename, b"fake-bytes", mime)},
        )


DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"


def test_docx_upload_accepted(client: TestClient, db_session: Session):
    user = _auth(client, db_session)
    course = _course(db_session, user.id)
    resp = _upload(client, course.id, "notes.docx", DOCX_MIME)
    assert resp.status_code == 201
    assert resp.json()["processing_status"] in ("pending", "processing")


def test_png_image_upload_accepted(client: TestClient, db_session: Session):
    user = _auth(client, db_session)
    course = _course(db_session, user.id)
    resp = _upload(client, course.id, "diagram.png", "image/png")
    assert resp.status_code == 201


def test_jpeg_image_upload_accepted(client: TestClient, db_session: Session):
    user = _auth(client, db_session)
    course = _course(db_session, user.id)
    resp = _upload(client, course.id, "scan.jpg", "image/jpeg")
    assert resp.status_code == 201


def test_unknown_type_still_rejected(client: TestClient, db_session: Session):
    user = _auth(client, db_session)
    course = _course(db_session, user.id)
    resp = _upload(client, course.id, "data.xyz", "application/x-unknown")
    assert resp.status_code == 400
