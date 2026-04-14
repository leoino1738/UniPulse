from fastapi.testclient import TestClient
from sqlmodel import Session

from models.content import CourseMaterial, MaterialType, ProcessingStatus
from models.course import CourseUnit


def _auth(client: TestClient) -> None:
    resp = client.post(
        "/api/auth/register",
        json={
            "email": "student@uni.edu.au",
            "password": "securepassword",
            "name": "Test Student",
            "university": "UNSW",
        },
    )
    client.cookies.set("access_token", resp.cookies["access_token"])


def _create_course(client: TestClient, code: str = "TEST101") -> dict:
    resp = client.post(
        "/api/courses/",
        json={
            "name": "Test Course",
            "code": code,
            "university": "UNSW",
            "semester": "2026-T1",
        },
    )
    return resp.json()


# ── POST /api/courses ──


def test_create_course(client: TestClient, db_session):
    _auth(client)
    resp = client.post(
        "/api/courses/",
        json={
            "name": "Algorithms",
            "code": "COMP3821",
            "university": "UNSW",
            "semester": "2026-T2",
        },
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["name"] == "Algorithms"
    assert data["code"] == "COMP3821"
    assert "id" in data
    assert "owner_id" in data


def test_create_course_unauthenticated(client: TestClient):
    resp = client.post(
        "/api/courses/",
        json={
            "name": "Algorithms",
            "code": "COMP3821",
            "university": "UNSW",
            "semester": "2026-T2",
        },
    )
    assert resp.status_code == 401


# ── GET /api/courses ──


def test_list_courses(client: TestClient, db_session):
    _auth(client)
    _create_course(client, code="A101")
    _create_course(client, code="B202")

    resp = client.get("/api/courses/")
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) == 2
    codes = {c["code"] for c in data}
    assert codes == {"A101", "B202"}


def test_list_courses_empty(client: TestClient, db_session):
    _auth(client)
    resp = client.get("/api/courses/")
    assert resp.status_code == 200
    assert resp.json() == []


def test_list_courses_unauthenticated(client: TestClient):
    resp = client.get("/api/courses/")
    assert resp.status_code == 401


# ── GET /api/courses/{id} (detail) ──


def test_get_course_detail(client: TestClient, db_session: Session):
    _auth(client)
    course = _create_course(client)
    course_id = course["id"]

    # Add a unit
    unit_resp = client.post(
        f"/api/courses/{course_id}/units",
        json={"name": "Week 1", "order": 1, "description": "Intro"},
    )
    unit_id = unit_resp.json()["id"]

    # Add a material linked to the unit
    material = CourseMaterial(
        course_id=course_id,
        unit_id=unit_id,
        title="lecture.pdf",
        type=MaterialType.PDF,
        file_url="https://example.com/lecture.pdf",
        processing_status=ProcessingStatus.COMPLETED,
    )
    db_session.add(material)
    db_session.commit()

    resp = client.get(f"/api/courses/{course_id}")
    assert resp.status_code == 200
    data = resp.json()

    # Course fields
    assert data["id"] == course_id
    assert data["code"] == "TEST101"

    # Units with nested materials
    assert len(data["units"]) == 1
    assert data["units"][0]["name"] == "Week 1"
    assert len(data["units"][0]["materials"]) == 1
    assert data["units"][0]["materials"][0]["title"] == "lecture.pdf"

    # Flat materials list
    assert len(data["materials"]) == 1


def test_get_course_detail_no_units(client: TestClient, db_session):
    _auth(client)
    course = _create_course(client)

    resp = client.get(f"/api/courses/{course['id']}")
    assert resp.status_code == 200
    data = resp.json()
    assert data["units"] == []
    assert data["materials"] == []


def test_get_course_not_found(client: TestClient, db_session):
    _auth(client)
    resp = client.get("/api/courses/9999")
    assert resp.status_code == 404


def test_get_course_not_owner(client: TestClient, db_session: Session):
    """User cannot see another user's course."""
    _auth(client)
    course = _create_course(client)

    # Register a second user
    resp2 = client.post(
        "/api/auth/register",
        json={
            "email": "other@uni.edu.au",
            "password": "securepassword",
            "name": "Other Student",
            "university": "UNSW",
        },
    )
    client.cookies.set("access_token", resp2.cookies["access_token"])

    resp = client.get(f"/api/courses/{course['id']}")
    assert resp.status_code == 404


# ── POST /api/courses/{id}/units ──


def test_create_unit(client: TestClient, db_session):
    _auth(client)
    course = _create_course(client)

    resp = client.post(
        f"/api/courses/{course['id']}/units",
        json={"name": "Week 1", "order": 1, "description": "Introduction"},
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["name"] == "Week 1"
    assert data["course_id"] == course["id"]


def test_create_unit_no_description(client: TestClient, db_session):
    _auth(client)
    course = _create_course(client)

    resp = client.post(
        f"/api/courses/{course['id']}/units",
        json={"name": "Week 2", "order": 2},
    )
    assert resp.status_code == 201
    assert resp.json()["description"] is None


def test_create_unit_not_owner(client: TestClient, db_session):
    _auth(client)
    course = _create_course(client)

    # Switch to different user
    resp2 = client.post(
        "/api/auth/register",
        json={
            "email": "other@uni.edu.au",
            "password": "securepassword",
            "name": "Other",
            "university": "UNSW",
        },
    )
    client.cookies.set("access_token", resp2.cookies["access_token"])

    resp = client.post(
        f"/api/courses/{course['id']}/units",
        json={"name": "Hacked Unit", "order": 1},
    )
    assert resp.status_code == 404
