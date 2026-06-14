"""Tests for the GET /api/study/questions/attempts/{course_id} endpoint."""
from fastapi.testclient import TestClient
from sqlmodel import Session

from models.content import (
    CourseMaterial,
    MaterialType,
    ProcessingStatus,
)
from models.course import Course
from models.question import Difficulty, GeneratedQuestion, QuestionType, UserAttempt
from models.user import User


# ── Helpers ───────────────────────────────────────────────────────────────────


def _register(
    client: TestClient,
    db_session: Session,
    *,
    email: str = "student@uni.edu.au",
    name: str = "Student",
) -> User:
    response = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "password": "securepassword",
            "name": name,
            "university": "RMIT",
        },
    )
    assert response.status_code in (200, 201), response.text
    client.cookies.set("access_token", response.cookies["access_token"])
    return db_session.query(User).filter(User.email == email).first()


def _make_course(db_session: Session, owner_id: int, code: str = "ATT101") -> Course:
    course = Course(
        name="Attempts Test Course",
        code=code,
        university="RMIT",
        semester="2026-T1",
        owner_id=owner_id,
    )
    db_session.add(course)
    db_session.commit()
    db_session.refresh(course)
    return course


def _make_material(db_session: Session, course_id: int) -> CourseMaterial:
    material = CourseMaterial(
        course_id=course_id,
        title="lecture.pdf",
        type=MaterialType.PDF,
        file_url="https://example.com/lecture.pdf",
        processing_status=ProcessingStatus.COMPLETED,
        extracted_text="Sample lecture text.",
    )
    db_session.add(material)
    db_session.commit()
    db_session.refresh(material)
    return material


def _make_question(
    db_session: Session,
    course_id: int,
    material_id: int,
    *,
    text: str = "What is backpropagation?",
) -> GeneratedQuestion:
    question = GeneratedQuestion(
        course_id=course_id,
        source_material_id=material_id,
        question_text=text,
        question_type=QuestionType.SHORT_ANSWER,
        correct_answer="A method for training neural nets.",
        explanation="Used in gradient-based learning.",
        difficulty=Difficulty.MEDIUM,
    )
    db_session.add(question)
    db_session.commit()
    db_session.refresh(question)
    return question


def _make_attempt(
    db_session: Session,
    question_id: int,
    user_id: int,
    *,
    answer: str = "It's how nets learn.",
    score: float = 0.75,
    feedback: str = "Nice answer!",
) -> UserAttempt:
    attempt = UserAttempt(
        question_id=question_id,
        user_id=user_id,
        answer_text=answer,
        score=score,
        feedback=feedback,
    )
    db_session.add(attempt)
    db_session.commit()
    db_session.refresh(attempt)
    return attempt


# ── Tests ─────────────────────────────────────────────────────────────────────


class TestAttemptHistoryEndpoint:

    def test_requires_authentication(self, client: TestClient):
        """Endpoint requires a valid auth cookie."""
        client.cookies.clear()
        response = client.get("/api/study/questions/attempts/1")
        assert response.status_code in (401, 403)

    def test_returns_only_current_user_attempts(
        self, client: TestClient, db_session: Session
    ):
        """Endpoint must filter out attempts that belong to other users."""
        owner = _register(client, db_session, email="owner@uni.edu.au")
        course = _make_course(db_session, owner.id)
        material = _make_material(db_session, course.id)
        question = _make_question(db_session, course.id, material.id)

        # Owner attempt
        my_attempt = _make_attempt(
            db_session, question.id, owner.id, answer="my answer", score=0.9
        )

        # Other user's attempt on the same question
        other = User(
            email="other@uni.edu.au",
            password_hash="x",
            name="Other",
            university="RMIT",
        )
        db_session.add(other)
        db_session.commit()
        db_session.refresh(other)
        _make_attempt(
            db_session, question.id, other.id, answer="someone else", score=0.1
        )

        response = client.get(f"/api/study/questions/attempts/{course.id}")
        assert response.status_code == 200, response.text
        data = response.json()
        assert data["count"] == 1
        assert data["attempts"][0]["attempt_id"] == my_attempt.id
        assert data["attempts"][0]["answer_text"] == "my answer"

    def test_filters_by_course(
        self, client: TestClient, db_session: Session
    ):
        """Attempts on questions in another course must not appear."""
        user = _register(client, db_session)
        course_a = _make_course(db_session, user.id, code="CRSA101")
        course_b = _make_course(db_session, user.id, code="CRSB202")
        material_a = _make_material(db_session, course_a.id)
        material_b = _make_material(db_session, course_b.id)
        question_a = _make_question(
            db_session, course_a.id, material_a.id, text="Q in A"
        )
        question_b = _make_question(
            db_session, course_b.id, material_b.id, text="Q in B"
        )
        _make_attempt(db_session, question_a.id, user.id, answer="answer A")
        _make_attempt(db_session, question_b.id, user.id, answer="answer B")

        response = client.get(f"/api/study/questions/attempts/{course_a.id}")
        assert response.status_code == 200, response.text
        data = response.json()
        assert data["count"] == 1
        assert data["attempts"][0]["question_text"] == "Q in A"

    def test_includes_source_material_title(
        self, client: TestClient, db_session: Session
    ):
        """Each attempt should include the source material's title."""
        user = _register(client, db_session)
        course = _make_course(db_session, user.id)
        material = _make_material(db_session, course.id)
        question = _make_question(db_session, course.id, material.id)
        _make_attempt(db_session, question.id, user.id)

        response = client.get(f"/api/study/questions/attempts/{course.id}")
        assert response.status_code == 200, response.text
        data = response.json()
        assert data["attempts"][0]["source_material_title"] == material.title

    def test_attempts_sorted_descending_by_created_at(
        self, client: TestClient, db_session: Session
    ):
        """Newest attempts must appear first."""
        user = _register(client, db_session)
        course = _make_course(db_session, user.id)
        material = _make_material(db_session, course.id)
        question = _make_question(db_session, course.id, material.id)

        first = _make_attempt(db_session, question.id, user.id, answer="first")
        second = _make_attempt(db_session, question.id, user.id, answer="second")
        third = _make_attempt(db_session, question.id, user.id, answer="third")

        response = client.get(f"/api/study/questions/attempts/{course.id}")
        assert response.status_code == 200, response.text
        ids = [a["attempt_id"] for a in response.json()["attempts"]]
        assert ids == [third.id, second.id, first.id]

    def test_empty_when_no_attempts(
        self, client: TestClient, db_session: Session
    ):
        """An empty list is returned when the user has no attempts yet."""
        user = _register(client, db_session)
        course = _make_course(db_session, user.id)

        response = client.get(f"/api/study/questions/attempts/{course.id}")
        assert response.status_code == 200, response.text
        data = response.json()
        assert data["count"] == 0
        assert data["attempts"] == []

    def test_route_does_not_collide_with_questions_list(
        self, client: TestClient, db_session: Session
    ):
        """GET /questions/attempts/<id> resolves to the attempts route."""
        user = _register(client, db_session)
        course = _make_course(db_session, user.id)

        # Hitting the attempts route must return the attempts payload shape, not
        # the questions list shape.
        response = client.get(f"/api/study/questions/attempts/{course.id}")
        assert response.status_code == 200, response.text
        data = response.json()
        assert "attempts" in data
        assert "count" in data
