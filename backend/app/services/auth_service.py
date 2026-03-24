from datetime import datetime, timedelta, timezone
from typing import Annotated

import bcrypt
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlmodel import Session, select

from config import settings
from models.base import get_session
from models.user import User
from schemas.auth_schemas import LoginRequest, RegisterRequest, TokenResponse

security = HTTPBearer()


class AuthService:
    def __init__(self, db: Session):
        self.db = db

    def register(self, request: RegisterRequest) -> User:
        existing = self.db.exec(
            select(User).where(User.email == request.email)
        ).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered",
            )
        user = User(
            email=request.email,
            password_hash=bcrypt.hashpw(
                request.password.encode(), bcrypt.gensalt()
            ).decode(),
            name=request.name,
            university=request.university,
        )
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user

    def login(self, request: LoginRequest) -> TokenResponse | None:
        user = self.db.exec(
            select(User).where(User.email == request.email)
        ).first()
        if not user or not bcrypt.checkpw(
            request.password.encode(), user.password_hash.encode()
        ):
            return None
        return TokenResponse(
            access_token=self._create_access_token(user.id),
            refresh_token=self._create_refresh_token(user.id),
        )

    def refresh(self, refresh_token: str) -> TokenResponse | None:
        payload = self._decode_token(refresh_token)
        if not payload:
            return None
        user = self.db.get(User, int(payload["sub"]))
        if not user or not user.is_active:
            return None
        return TokenResponse(
            access_token=self._create_access_token(user.id),
            refresh_token=self._create_refresh_token(user.id),
        )

    def _create_access_token(self, user_id: int) -> str:
        expire = datetime.now(timezone.utc) + timedelta(
            minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
        )
        return jwt.encode(
            {"sub": str(user_id), "exp": expire},
            settings.JWT_SECRET_KEY,
            algorithm=settings.JWT_ALGORITHM,
        )

    def _create_refresh_token(self, user_id: int) -> str:
        expire = datetime.now(timezone.utc) + timedelta(
            days=settings.REFRESH_TOKEN_EXPIRE_DAYS
        )
        return jwt.encode(
            {"sub": str(user_id), "exp": expire},
            settings.JWT_SECRET_KEY,
            algorithm=settings.JWT_ALGORITHM,
        )

    def _decode_token(self, token: str) -> dict | None:
        try:
            return jwt.decode(
                token,
                settings.JWT_SECRET_KEY,
                algorithms=[settings.JWT_ALGORITHM],
            )
        except jwt.PyJWTError:
            return None


def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(security)],
    db: Annotated[Session, Depends(get_session)],
) -> User:
    try:
        payload = jwt.decode(
            credentials.credentials,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
        user_id = int(payload["sub"])
    except (jwt.PyJWTError, KeyError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token",
        )
    user = db.get(User, user_id)
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )
    return user
