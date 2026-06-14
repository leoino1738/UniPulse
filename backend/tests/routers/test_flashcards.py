"""Flashcard generation + set CRUD — exercises FlashcardService via the router.

The AI call is mocked so the test is deterministic and offline; everything else
(persistence, ownership, listing, content fallback) runs for real.
"""

from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlmodel import Session

from models.content import CourseMaterial, MaterialType, ProcessingStatus
from models.course import Course
from models.user import User
from services.flashcard_service import Card, CardsResponse


def _register(client: TestClient, db_session: Session, email: str = "fc@uni.edu.au") -> User:
    response = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "password": "securepassword",
            "name": "Flashcard User",
            "university": "UNSW",
        },
    )
    assert response.status_code == 201, response.text
    return db_session.query(User).filter(User.email == email).first()


def _course(db_session: Session, owner_id: int) -> Course:
    course = Course(
        name="FC Course", code="FC101", university="UNSW",
        semester="2026-T1", owner_id=owner_id,
    )
    db_session.add(course)
    db_session.commit()
    db_session.refresh(course)
    return course


def _material(db_session: Session, course_id: int, extracted_text: str | None = "Neural nets learn weights.") -> CourseMaterial:
    material = CourseMaterial(
        course_id=course_id, title="lecture.pdf", type=MaterialType.PDF,
        file_url="https://spaces.example.com/m.pdf",
        processing_status=ProcessingStatus.COMPLETED,
        extracted_text=extracted_text,
    )
    db_session.add(material)
    db_session.commit()
    db_session.refresh(material)
    return material


def test_generate_lists_gets_and_deletes_a_set(client: TestClient, db_session: Session):
    user = _register(client, db_session)
    course = _course(db_session, user.id)
    material = _material(db_session, course.id)

    mock = CardsResponse(cards=[Card(front="Q1", back="A1"), Card(front="Q2", back="A2")])
    with patch("services.flashcard_service.call_ai", return_value=mock):
        created = client.post(
            "/api/flashcards/generate",
            json={"course_id": course.id, "material_id": material.id, "count": 2},
        )
    assert created.status_code == 201, created.text
    body = created.json()
    assert body["card_count"] == 2
    assert body["cards"][0]["front"] == "Q1"
    set_id = body["id"]

    listed = client.get("/api/flashcards/")
    assert listed.status_code == 200
    assert len(listed.json()) == 1

    filtered = client.get(f"/api/flashcards/?course_id={course.id}")
    assert len(filtered.json()) == 1

    fetched = client.get(f"/api/flashcards/{set_id}")
    assert fetched.status_code == 200
    assert len(fetched.json()["cards"]) == 2

    assert client.delete(f"/api/flashcards/{set_id}").status_code == 204
    assert client.get("/api/flashcards/").json() == []


def test_generate_for_missing_material_returns_404(client: TestClient, db_session: Session):
    _register(client, db_session)
    response = client.post(
        "/api/flashcards/generate",
        json={"course_id": 1, "material_id": 999, "count": 5},
    )
    assert response.status_code == 404


def test_generate_with_no_content_returns_400(client: TestClient, db_session: Session):
    user = _register(client, db_session)
    course = _course(db_session, user.id)
    material = _material(db_session, course.id, extracted_text=None)
    response = client.post(
        "/api/flashcards/generate",
        json={"course_id": course.id, "material_id": material.id, "count": 5},
    )
    assert response.status_code == 400


def test_get_missing_set_returns_404(client: TestClient, db_session: Session):
    _register(client, db_session)
    assert client.get("/api/flashcards/999").status_code == 404


def test_delete_missing_set_returns_404(client: TestClient, db_session: Session):
    _register(client, db_session)
    assert client.delete("/api/flashcards/999").status_code == 404


def test_set_not_visible_to_other_user(client: TestClient, db_session: Session):
    user = _register(client, db_session, email="fcowner@uni.edu.au")
    course = _course(db_session, user.id)
    material = _material(db_session, course.id)
    mock = CardsResponse(cards=[Card(front="Q", back="A")])
    with patch("services.flashcard_service.call_ai", return_value=mock):
        set_id = client.post(
            "/api/flashcards/generate",
            json={"course_id": course.id, "material_id": material.id, "count": 1},
        ).json()["id"]

    client.cookies.clear()
    _register(client, db_session, email="fcintruder@uni.edu.au")
    assert client.get(f"/api/flashcards/{set_id}").status_code == 404
    assert client.delete(f"/api/flashcards/{set_id}").status_code == 404
