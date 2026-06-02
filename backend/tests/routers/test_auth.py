from fastapi.testclient import TestClient


def _register_user(client: TestClient) -> dict:
    """Helper — register a test user and return the response."""
    return client.post(
        "/api/auth/register",
        json={
            "email": "student@uni.edu.au",
            "password": "securepassword",
            "name": "Test Student",
            "university": "UNSW",
        },
    )


# ── Register ──


def test_register(client: TestClient):
    response = _register_user(client)
    assert response.status_code == 201
    assert response.json()["user"]["email"] == "student@uni.edu.au"
    assert response.json()["message"] == "Registration successful"


def test_register_sets_cookies(client: TestClient):
    response = _register_user(client)
    assert "access_token" in response.cookies
    assert "refresh_token" in response.cookies


def test_register_duplicate_email(client: TestClient):
    _register_user(client)
    response = _register_user(client)
    assert response.status_code == 400
    assert "already registered" in response.json()["detail"]


# ── Login ──


# ── Register ──

def test_register(client: TestClient):
    response = _register_user(client)
    assert response.status_code == 201
    assert response.json()["user"]["email"] == "student@uni.edu.au"
    assert response.json()["message"] == "Registration successful"


def test_register_sets_cookies(client: TestClient):
    response = _register_user(client)
    assert "access_token" in response.cookies
    assert "refresh_token" in response.cookies


def test_register_duplicate_email(client: TestClient):
    _register_user(client)
    response = _register_user(client)
    assert response.status_code == 400
    assert "already registered" in response.json()["detail"]


# ── Login ──

def test_login(client: TestClient):
    _register_user(client)
    response = client.post(
        "/api/auth/login",
        json={
            "email": "student@uni.edu.au",
            "password": "securepassword",
        },
    )
    assert response.status_code == 200
    assert response.json()["message"] == "Login successful"


def test_login_sets_cookies(client: TestClient):
    _register_user(client)
    response = client.post(
        "/api/auth/login",
        json={
            "email": "student@uni.edu.au",
            "password": "securepassword",
        },
    )
    assert "access_token" in response.cookies
    assert "refresh_token" in response.cookies


def test_login_wrong_password(client: TestClient):
    _register_user(client)
    response = client.post(
        "/api/auth/login",
        json={
            "email": "student@uni.edu.au",
            "password": "wrongpassword",
        },
    )
    assert response.status_code == 401


def test_login_nonexistent_user(client: TestClient):
    response = client.post(
        "/api/auth/login",
        json={
            "email": "nobody@uni.edu.au",
            "password": "whatever",
        },
    )
    assert response.status_code == 401


# ── Refresh ──


def test_refresh(client: TestClient):
    _register_user(client)
    login_resp = client.post(
        "/api/auth/login",
        json={
            "email": "student@uni.edu.au",
            "password": "securepassword",
        },
    )
    # Use the refresh token cookie from login
    client.cookies.set("refresh_token", login_resp.cookies["refresh_token"])
    response = client.post("/api/auth/refresh")
    assert response.status_code == 200
    assert "access_token" in response.cookies


def test_refresh_no_token(client: TestClient):
    response = client.post("/api/auth/refresh")
    assert response.status_code == 401
    assert "No refresh token" in response.json()["detail"]


# ── Logout ──


def test_logout(client: TestClient):
    _register_user(client)
    response = client.post("/api/auth/logout")
    assert response.status_code == 200
    assert response.json()["message"] == "Logged out"


# ── Protected route via cookie ──


def test_protected_route_with_cookie(client: TestClient):
    """Verify that a logged-in user can access protected endpoints via cookie."""
    _register_user(client)
    login_resp = client.post(
        "/api/auth/login",
        json={
            "email": "student@uni.edu.au",
            "password": "securepassword",
        },
    )
    # Set the access_token cookie for subsequent requests
    client.cookies.set("access_token", login_resp.cookies["access_token"])
    # Hit a protected endpoint (list courses requires auth)
    response = client.get("/api/courses/")
    assert response.status_code == 200


def test_protected_route_no_cookie(client: TestClient):
    """Verify that unauthenticated requests are rejected."""
    response = client.get("/api/courses/")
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
    client.post("/api/auth/login", json={
        "email": "student@uni.edu.au",
        "password": "securepassword",
    })
    # Auth is cookie-based; a Bearer header alone (no access_token cookie) must be rejected.
    client.cookies.clear()
    response = client.get(
        "/api/courses/",
        headers={"Authorization": "Bearer not-a-valid-cookie-token"}
    )
    assert response.status_code == 401


def test_login_nonexistent_user(client: TestClient):
    response = client.post(
        "/api/auth/login",
        json={"email": "nobody@uni.edu.au", "password": "whatever"},
    )
    assert response.status_code == 401


# ── Refresh ──

def test_refresh(client: TestClient):
    _register_user(client)
    login_resp = client.post(
        "/api/auth/login",
        json={"email": "student@uni.edu.au", "password": "securepassword"},
    )
    client.cookies.set("refresh_token", login_resp.cookies["refresh_token"])
    response = client.post("/api/auth/refresh")
    assert response.status_code == 200
    assert "access_token" in response.cookies


def test_refresh_no_token(client: TestClient):
    response = client.post("/api/auth/refresh")
    assert response.status_code == 401
    assert "No refresh token" in response.json()["detail"]


# ── Logout ──

def test_logout(client: TestClient):
    _register_user(client)
    response = client.post("/api/auth/logout")
    assert response.status_code == 200
    assert response.json()["message"] == "Logged out"


# ── Protected routes ──

def test_protected_route_with_cookie(client: TestClient):
    _register_user(client)
    login_resp = client.post(
        "/api/auth/login",
        json={"email": "student@uni.edu.au", "password": "securepassword"},
    )
    client.cookies.set("access_token", login_resp.cookies["access_token"])
    response = client.get("/api/courses/")
    assert response.status_code == 200


def test_protected_route_no_cookie(client: TestClient):
    response = client.get("/api/courses/")
    assert response.status_code == 401