from fastapi.testclient import TestClient


def test_register(client: TestClient):
    response = client.post("/api/auth/register", json={
        "email": "student@uni.edu.au",
        "password": "securepassword",
        "name": "Test Student",
        "university": "UNSW",
    })
    assert response.status_code == 201
    assert response.json()["email"] == "student@uni.edu.au"


def test_login(client: TestClient):
    client.post("/api/auth/register", json={
        "email": "student@uni.edu.au",
        "password": "securepassword",
        "name": "Test Student",
    })
    response = client.post("/api/auth/login", json={
        "email": "student@uni.edu.au",
        "password": "securepassword",
    })
    assert response.status_code == 200
    assert "access_token" in response.json()


def test_login_wrong_password(client: TestClient):
    response = client.post("/api/auth/login", json={
        "email": "student@uni.edu.au",
        "password": "wrongpassword",
    })
    assert response.status_code == 401
