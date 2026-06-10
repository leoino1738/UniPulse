"""Calendar event CRUD — exercises CalendarService end-to-end via the router."""

from fastapi.testclient import TestClient


def _register(client: TestClient, email: str = "cal@uni.edu.au") -> None:
    response = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "password": "securepassword",
            "name": "Cal User",
            "university": "UNSW",
        },
    )
    assert response.status_code == 201, response.text


def test_create_event_returns_201(client: TestClient):
    _register(client)
    response = client.post(
        "/api/calendar/",
        json={
            "title": "Final Exam",
            "event_type": "quiz",
            "date": "2026-06-20T10:00:00",
        },
    )
    assert response.status_code == 201, response.text
    data = response.json()
    assert data["title"] == "Final Exam"
    assert data["event_type"] == "quiz"
    assert data["all_day"] is False


def test_list_events_returns_created(client: TestClient):
    _register(client)
    client.post(
        "/api/calendar/",
        json={"title": "Study block", "event_type": "study", "date": "2026-06-21T09:00:00"},
    )
    response = client.get("/api/calendar/")
    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["title"] == "Study block"


def test_delete_event_removes_it(client: TestClient):
    _register(client)
    event_id = client.post(
        "/api/calendar/",
        json={"title": "Lecture", "event_type": "lecture", "date": "2026-06-22T14:00:00"},
    ).json()["id"]
    assert client.delete(f"/api/calendar/{event_id}").status_code == 204
    assert client.get("/api/calendar/").json() == []


def test_delete_nonexistent_event_returns_404(client: TestClient):
    _register(client)
    assert client.delete("/api/calendar/999").status_code == 404


def test_event_not_deletable_by_other_user(client: TestClient):
    _register(client, email="owner2@uni.edu.au")
    event_id = client.post(
        "/api/calendar/",
        json={"title": "Owned", "event_type": "other", "date": "2026-06-23T08:00:00"},
    ).json()["id"]

    client.cookies.clear()
    _register(client, email="intruder2@uni.edu.au")
    assert client.delete(f"/api/calendar/{event_id}").status_code == 404
