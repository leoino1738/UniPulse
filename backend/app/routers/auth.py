from typing import Annotated
from urllib.parse import urlencode

from fastapi import APIRouter, Depends, File, HTTPException, Request, Response, UploadFile, status
from fastapi.responses import RedirectResponse
from authlib.integrations.httpx_client import AsyncOAuth2Client
from sqlmodel import Session

from config import settings
from models.base import get_session
from schemas.auth_schemas import (
    AuthResponse,
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
    TokenPair,
    UpdateProfileRequest,
    UserResponse,
)
from services.auth_service import AuthService, get_current_user
from models.user import User

router = APIRouter()

COOKIE_SECURE = settings.APP_ENV != "development"
COOKIE_SAMESITE = "lax"

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo"


def _set_auth_cookies(response: Response, tokens: TokenPair) -> None:
    response.set_cookie(
        key="access_token",
        value=tokens.access_token,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite=COOKIE_SAMESITE,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
    )
    response.set_cookie(
        key="refresh_token",
        value=tokens.refresh_token,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite=COOKIE_SAMESITE,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60,
        path="/api/auth",
    )


def _clear_auth_cookies(response: Response) -> None:
    response.delete_cookie(key="access_token", path="/")
    response.delete_cookie(key="refresh_token", path="/api/auth")


def _user_response(user: User) -> UserResponse:
    return UserResponse(
        id=user.id,
        email=user.email,
        name=user.name,
        university=user.university,
        role=user.role.value,
        avatar_url=user.avatar_url,
        is_verified=user.is_verified,
        student_id=user.student_id,
    )


# ── Existing endpoints ─────────────────────────────────────────────────────────

@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
async def register(
    request: RegisterRequest,
    response: Response,
    db: Annotated[Session, Depends(get_session)],
):
    service = AuthService(db)
    user, tokens = service.register(request)
    _set_auth_cookies(response, tokens)
    # Send verification email (non-blocking — don't fail registration if email fails)
    try:
        await service.send_verification_email(user)
    except Exception:
        pass
    return AuthResponse(message="Registration successful", user=_user_response(user))


@router.post("/login", response_model=AuthResponse)
async def login(
    request: LoginRequest,
    response: Response,
    db: Annotated[Session, Depends(get_session)],
):
    result = AuthService(db).login(request)
    if not result:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials"
        )
    user, tokens = result
    _set_auth_cookies(response, tokens)
    return AuthResponse(message="Login successful", user=_user_response(user))


@router.post("/refresh", response_model=AuthResponse)
async def refresh_token(
    request: Request,
    response: Response,
    db: Annotated[Session, Depends(get_session)],
):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="No refresh token")
    result = AuthService(db).refresh(token)
    if not result:
        _clear_auth_cookies(response)
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired refresh token")
    user, tokens = result
    _set_auth_cookies(response, tokens)
    return AuthResponse(message="Token refreshed", user=_user_response(user))


@router.get("/google")
async def google_login():
    client = AsyncOAuth2Client(
        client_id=settings.GOOGLE_CLIENT_ID,
        redirect_uri=settings.GOOGLE_REDIRECT_URI,
        scope="openid email profile",
    )
    uri, _ = client.create_authorization_url(GOOGLE_AUTH_URL)
    return RedirectResponse(uri)


@router.get("/google/callback")
async def google_callback(
    code: str,
    response: Response,
    db: Annotated[Session, Depends(get_session)],
):
    client = AsyncOAuth2Client(
        client_id=settings.GOOGLE_CLIENT_ID,
        client_secret=settings.GOOGLE_CLIENT_SECRET,
        redirect_uri=settings.GOOGLE_REDIRECT_URI,
    )
    token = await client.fetch_token(GOOGLE_TOKEN_URL, code=code)
    userinfo_response = await client.get(GOOGLE_USERINFO_URL)
    userinfo = userinfo_response.json()
    email = userinfo.get("email")
    name = userinfo.get("name", email)
    if not email:
        raise HTTPException(status_code=400, detail="Could not retrieve email from Google")

    user, tokens = AuthService(db).find_or_create_oauth_user(email=email, name=name, provider="google")
    redirect = RedirectResponse(f"{settings.FRONTEND_URL}/auth/callback", status_code=302)
    redirect.set_cookie(key="access_token", value=tokens.access_token, httponly=True, secure=COOKIE_SECURE, samesite=COOKIE_SAMESITE, max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60, path="/")
    redirect.set_cookie(key="refresh_token", value=tokens.refresh_token, httponly=True, secure=COOKIE_SECURE, samesite=COOKIE_SAMESITE, max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60, path="/api/auth")
    return redirect


@router.post("/logout")
async def logout(response: Response):
    _clear_auth_cookies(response)
    return {"message": "Logged out"}


# ── New profile endpoints ──────────────────────────────────────────────────────

@router.get("/me", response_model=UserResponse)
async def get_me(current_user: Annotated[User, Depends(get_current_user)]):
    return _user_response(current_user)


@router.patch("/me", response_model=UserResponse)
async def update_me(
    request: UpdateProfileRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    service = AuthService(db)
    email_changed = request.email and request.email != current_user.email
    user = service.update_profile(current_user, request)
    if email_changed:
        try:
            await service.send_verification_email(user)
        except Exception:
            pass
    return _user_response(user)


@router.post("/me/avatar", response_model=UserResponse)
async def upload_avatar(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
    file: UploadFile = File(...),
):
    # Re-fetch user in this session so we can commit changes
    service = AuthService(db)
    user = service.get_user(current_user.id)
    await service.upload_avatar(user, file)
    return _user_response(user)


@router.post("/change-password", status_code=status.HTTP_204_NO_CONTENT)
async def change_password(
    request: ChangePasswordRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    service = AuthService(db)
    user = service.get_user(current_user.id)
    service.change_password(user, request)


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
async def delete_account(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
    response: Response,
):
    service = AuthService(db)
    user = service.get_user(current_user.id)
    service.delete_account(user)
    _clear_auth_cookies(response)


# ── Password reset endpoints ───────────────────────────────────────────────────

@router.post("/forgot-password", status_code=status.HTTP_204_NO_CONTENT)
async def forgot_password(
    request: ForgotPasswordRequest,
    db: Annotated[Session, Depends(get_session)],
):
    await AuthService(db).initiate_password_reset(request)


@router.post("/reset-password", status_code=status.HTTP_204_NO_CONTENT)
async def reset_password(
    request: ResetPasswordRequest,
    db: Annotated[Session, Depends(get_session)],
):
    AuthService(db).complete_password_reset(request)


# ── Email verification endpoints ───────────────────────────────────────────────

@router.get("/verify-email", status_code=status.HTTP_204_NO_CONTENT)
async def verify_email(
    token: str,
    db: Annotated[Session, Depends(get_session)],
):
    AuthService(db).verify_email(token)


@router.post("/resend-verification", status_code=status.HTTP_204_NO_CONTENT)
async def resend_verification(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_session)],
):
    if current_user.is_verified:
        raise HTTPException(status_code=400, detail="Email is already verified")
    service = AuthService(db)
    user = service.get_user(current_user.id)
    try:
        await service.send_verification_email(user)
    except Exception:
        raise HTTPException(status_code=500, detail="Failed to send verification email")
