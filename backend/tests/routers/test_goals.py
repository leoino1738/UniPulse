"""Weekly study-goal CRUD — exercises GoalService end-to-end via the router."""

from fastapi.testclient import TestClient


def _register(client: TestClient, email: str = "goals@uni.edu.au") -> None:
    response = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "password": "securepassword",
            "name": "Goal User",
            "university": "UNSW",
        },
    )
    assert response.status_code == 201, response.text


def test_create_goal_returns_201_and_defaults_undone(client: TestClient):
    _register(client)
    response = client.post("/api/goals/", json={"text": "Finish chapter 3"})
    assert response.status_code == 201, response.text
    data = response.json()
    assert data["text"] == "Finish chapter 3"
    assert data["done"] is False
    assert "week_start" in data


def test_list_goals_returns_current_week(client: TestClient):
    _register(client)
    client.post("/api/goals/", json={"text": "Goal A"})
    client.post("/api/goals/", json={"text": "Goal B"})
    response = client.get("/api/goals/")
    assert response.status_code == 200
    assert {g["text"] for g in response.json()} == {"Goal A", "Goal B"}


def test_update_goal_marks_done(client: TestClient):
    _register(client)
    goal_id = client.post("/api/goals/", json={"text": "x"}).json()["id"]
    response = client.patch(f"/api/goals/{goal_id}", json={"done": True})
    assert response.status_code == 200
    assert response.json()["done"] is True


def test_update_goal_edits_text(client: TestClient):
    _register(client)
    goal_id = client.post("/api/goals/", json={"text": "old"}).json()["id"]
    response = client.patch(f"/api/goals/{goal_id}", json={"text": "new"})
    assert response.status_code == 200
    assert response.json()["text"] == "new"


def test_delete_goal_removes_it(client: TestClient):
    _register(client)
    goal_id = client.post("/api/goals/", json={"text": "x"}).json()["id"]
    assert client.delete(f"/api/goals/{goal_id}").status_code == 204
    assert client.get("/api/goals/").json() == []


def test_update_nonexistent_goal_returns_404(client: TestClient):
    _register(client)
    assert client.patch("/api/goals/999", json={"done": True}).status_code == 404


def test_delete_nonexistent_goal_returns_404(client: TestClient):
    _register(client)
    assert client.delete("/api/goals/999").status_code == 404


def test_goal_owned_by_other_user_is_not_accessible(client: TestClient):
    _register(client, email="owner@uni.edu.au")
    goal_id = client.post("/api/goals/", json={"text": "private"}).json()["id"]

    client.cookies.clear()
    _register(client, email="intruder@uni.edu.au")
    # Ownership is enforced in GoalService._get_owned → 404, not another user's row.
    assert client.patch(f"/api/goals/{goal_id}", json={"done": True}).status_code == 404
    assert client.delete(f"/api/goals/{goal_id}").status_code == 404
