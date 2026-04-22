import io
from unittest.mock import patch, MagicMock

from fastapi.testclient import TestClient
from sqlmodel import Session


def _auth(client: TestClient) -> None:
    """Register and set access cookie."""
    resp = client.post(
        "/api/auth/register",
        json={
            "email": "uploader@uni.edu.au",
            "password": "securepassword",
            "name": "Uploader",
            "university": "UNSW",
        },
    )
    client.cookies.set("access_token", resp.cookies["access_token"])


def _create_course(client: TestClient) -> int:
    resp = client.post(
        "/api/courses/",
        json={
            "name": "Test Course",
            "code": "TEST101",
            "university": "UNSW",
            "semester": "2026-T1",
        },
    )
    return resp.json()["id"]


# ── Valid uploads ──


@patch("services.storage_service.StorageService")
@patch("services.content_service.enqueue_processing")
def test_upload_pdf(mock_enqueue, mock_storage_cls, client: TestClient, db_session):
    mock_storage_cls.return_value.upload_file.return_value = "https://spaces.example.com/materials/1/test.pdf"
    _auth(client)
    course_id = _create_course(client)

    response = client.post(
        "/api/content/upload",
        data={"course_id": str(course_id), "title": "Lecture 1"},
        files={"file": ("test.pdf", b"fake pdf content", "application/pdf")},
    )
    assert response.status_code == 201
    data = response.json()
    assert data["type"] == "pdf"
    assert data["processing_status"] == "pending"
    assert data["title"] == "Lecture 1"
    mock_enqueue.assert_called_once()


@patch("services.storage_service.StorageService")
@patch("services.content_service.enqueue_processing")
def test_upload_pptx(mock_enqueue, mock_storage_cls, client: TestClient, db_session):
    mock_storage_cls.return_value.upload_file.return_value = "https://spaces.example.com/materials/1/slides.pptx"
    _auth(client)
    course_id = _create_course(client)

    response = client.post(
        "/api/content/upload",
        data={"course_id": str(course_id), "title": "Week 1 Slides"},
        files={
            "file": (
                "slides.pptx",
                b"fake pptx",
                "application/vnd.openxmlformats-officedocument.presentationml.presentation",
            )
        },
    )
    assert response.status_code == 201
    assert response.json()["type"] == "slides"


@patch("services.storage_service.StorageService")
@patch("services.content_service.enqueue_processing")
def test_upload_mp3(mock_enqueue, mock_storage_cls, client: TestClient, db_session):
    mock_storage_cls.return_value.upload_file.return_value = "https://spaces.example.com/materials/1/audio.mp3"
    _auth(client)
    course_id = _create_course(client)

    response = client.post(
        "/api/content/upload",
        data={"course_id": str(course_id)},
        files={"file": ("audio.mp3", b"fake audio", "audio/mpeg")},
    )
    assert response.status_code == 201
    assert response.json()["type"] == "lecture_recording"


# ── Invalid uploads ──


def test_upload_invalid_file_type(client: TestClient, db_session):
    _auth(client)
    course_id = _create_course(client)

    response = client.post(
        "/api/content/upload",
        data={"course_id": str(course_id)},
        files={"file": ("virus.exe", b"bad content", "application/x-msdownload")},
    )
    assert response.status_code == 400
    assert "not allowed" in response.json()["detail"]


def test_upload_txt_not_allowed(client: TestClient, db_session):
    _auth(client)
    course_id = _create_course(client)

    response = client.post(
        "/api/content/upload",
        data={"course_id": str(course_id)},
        files={"file": ("notes.txt", b"plain text", "text/plain")},
    )
    assert response.status_code == 400


def test_upload_unauthenticated(client: TestClient):
    response = client.post(
        "/api/content/upload",
        data={"course_id": "1"},
        files={"file": ("test.pdf", b"fake", "application/pdf")},
    )
    assert response.status_code == 401


@patch("services.storage_service.StorageService")
@patch("services.content_service.enqueue_processing")
def test_upload_uses_filename_as_default_title(
    mock_enqueue, mock_storage_cls, client: TestClient, db_session
):
    mock_storage_cls.return_value.upload_file.return_value = "https://spaces.example.com/materials/1/lecture.pdf"
    _auth(client)
    course_id = _create_course(client)

    response = client.post(
        "/api/content/upload",
        data={"course_id": str(course_id)},
        files={"file": ("lecture.pdf", b"fake pdf", "application/pdf")},
    )
    assert response.status_code == 201
    assert response.json()["title"] == "lecture.pdf"
