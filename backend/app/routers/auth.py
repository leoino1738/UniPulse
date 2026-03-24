from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlmodel import Session

from config import settings
from models.base import get_session
from schemas.auth_schemas import (
    AuthResponse,
    LoginRequest,
    RegisterRequest,
    TokenPair,
    UserResponse,
)
from services.auth_service import AuthService

router = APIRouter()

# Cookie settings — secure=True in production (HTTPS only)
COOKIE_SECURE = settings.APP_ENV != "development"
COOKIE_SAMESITE = "lax"


def _set_auth_cookies(response: Response, tokens: TokenPair) -> None:
    """Set access and refresh tokens as httpOnly cookies."""
    response.set_cookie(
        key="access_token",
        value=tokens.access_token,
        httponly=True,  # JS can't read — prevents XSS token theft
        secure=COOKIE_SECURE,
        samesite=COOKIE_SAMESITE,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,  # seconds
        path="/",
    )
    response.set_cookie(
        key="refresh_token",
        value=tokens.refresh_token,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite=COOKIE_SAMESITE,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60,  # seconds
        path="/api/auth",  # only sent to auth endpoints
    )


def _clear_auth_cookies(response: Response) -> None:
    """Remove auth cookies on logout."""
    response.delete_cookie(key="access_token", path="/")
    response.delete_cookie(key="refresh_token", path="/api/auth")


@router.post(
    "/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED
)
async def register(
    request: RegisterRequest,
    response: Response,
    db: Annotated[Session, Depends(get_session)],
):
    user, tokens = AuthService(db).register(request)
    _set_auth_cookies(response, tokens)
    return AuthResponse(
        message="Registration successful",
        user=UserResponse(
            id=user.id,
            email=user.email,
            name=user.name,
            university=user.university,
            role=user.role.value,
        ),
    )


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
    return AuthResponse(
        message="Login successful",
        user=UserResponse(
            id=user.id,
            email=user.email,
            name=user.name,
            university=user.university,
            role=user.role.value,
        ),
    )


@router.post("/refresh", response_model=AuthResponse)
async def refresh_token(
    request: Request,
    response: Response,
    db: Annotated[Session, Depends(get_session)],
):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No refresh token",
        )
    result = AuthService(db).refresh(token)
    if not result:
        _clear_auth_cookies(response)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )
    user, tokens = result
    _set_auth_cookies(response, tokens)
    return AuthResponse(
        message="Token refreshed",
        user=UserResponse(
            id=user.id,
            email=user.email,
            name=user.name,
            university=user.university,
            role=user.role.value,
        ),
    )


@router.post("/logout")
async def logout(response: Response):
    _clear_auth_cookies(response)
    return {"message": "Logged out"}
