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

def test_register_duplicate_email(client: TestClient):
    payload = {
        "email": "student@uni.edu.au",
        "password": "securepassword",
        "name": "Test Student",
    }
    client.post("/api/auth/register", json=payload)
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code == 400
    assert "already registered" in response.json()["detail"].lower()


def test_login_unregistered_email(client: TestClient):
    response = client.post("/api/auth/login", json={
        "email": "nobody@uni.edu.au",
        "password": "securepassword",
    })
    assert response.status_code == 401


def test_access_protected_route(client: TestClient):
    client.post("/api/auth/register", json={
        "email": "student@uni.edu.au",
        "password": "securepassword",
        "name": "Test Student",
    })
    login = client.post("/api/auth/login", json={
        "email": "student@uni.edu.au",
        "password": "securepassword",
    })
    token = login.json()["access_token"]
    response = client.get(
        "/api/courses/",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 200


def test_access_protected_route_no_token(client: TestClient):
    response = client.get("/api/courses/")
    assert response.status_code == 403


def test_access_protected_route_invalid_token(client: TestClient):
    response = client.get(
        "/api/courses/",
        headers={"Authorization": "Bearer this.is.invalid"}
    )
    assert response.status_code == 401


def test_refresh_token(client: TestClient):
    client.post("/api/auth/register", json={
        "email": "student@uni.edu.au",
        "password": "securepassword",
        "name": "Test Student",
    })
    login = client.post("/api/auth/login", json={
        "email": "student@uni.edu.au",
        "password": "securepassword",
    })
    token = login.json()["access_token"]
    response = client.post(
        "/api/auth/refresh",
        params={"refresh_token": token}
    )
    assert response.status_code == 200
    assert "access_token" in response.json()


def test_refresh_invalid_token(client: TestClient):
    response = client.post(
        "/api/auth/refresh",
        params={"refresh_token": "invalid.token.here"}
    )
    assert response.status_code == 401
