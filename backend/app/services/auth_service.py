from datetime import datetime, timedelta, timezone
from typing import Annotated

import bcrypt
import jwt
from fastapi import Depends, HTTPException, Request, status
from sqlmodel import Session, select

from config import settings
from models.base import get_session
from models.user import User
from schemas.auth_schemas import LoginRequest, RegisterRequest, TokenPair


class AuthService:
    def __init__(self, db: Session):
        self.db = db
    
    def find_or_create_oauth_user(self, email: str, name: str, provider: str) -> tuple[User, TokenPair]:
        """Find existing user or create new one from OAuth provider."""
        user = self.db.exec(select(User).where(User.email == email)).first()

        if not user:
            user = User(
                email=email,
                name=name,
                password_hash="oauth",
            )
            self.db.add(user)
            self.db.commit()
            self.db.refresh(user)

        tokens = TokenPair(
            access_token=self._create_access_token(user.id),
            refresh_token=self._create_refresh_token(user.id),
        )
        return user, tokens

    def register(self, request: RegisterRequest) -> tuple[User, TokenPair]:
        """Register a new user and return user + token pair."""
        existing = self.db.exec(select(User).where(User.email == request.email)).first()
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
        tokens = TokenPair(
            access_token=self._create_access_token(user.id),
            refresh_token=self._create_refresh_token(user.id),
        )
        return user, tokens

    def login(self, request: LoginRequest) -> tuple[User, TokenPair] | None:
        """Authenticate user and return user + token pair, or None if invalid."""
        user = self.db.exec(select(User).where(User.email == request.email)).first()
        if not user or not bcrypt.checkpw(
            request.password.encode(), user.password_hash.encode()
        ):
            return None
        tokens = TokenPair(
            access_token=self._create_access_token(user.id),
            refresh_token=self._create_refresh_token(user.id),
        )
        return user, tokens

    def refresh(self, refresh_token: str) -> tuple[User, TokenPair] | None:
        """Issue new token pair from a valid refresh token."""
        payload = self._decode_token(refresh_token)
        if not payload or payload.get("type") != "refresh":
            return None
        user = self.db.get(User, int(payload["sub"]))
        if not user or not user.is_active:
            return None
        tokens = TokenPair(
            access_token=self._create_access_token(user.id),
            refresh_token=self._create_refresh_token(user.id),
        )
        return user, tokens

    def _create_access_token(self, user_id: int) -> str:
        expire = datetime.now(timezone.utc) + timedelta(
            minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
        )
        return jwt.encode(
            {"sub": str(user_id), "exp": expire, "type": "access"},
            settings.JWT_SECRET_KEY,
            algorithm=settings.JWT_ALGORITHM,
        )

    def _create_refresh_token(self, user_id: int) -> str:
        expire = datetime.now(timezone.utc) + timedelta(
            days=settings.REFRESH_TOKEN_EXPIRE_DAYS
        )
        return jwt.encode(
            {"sub": str(user_id), "exp": expire, "type": "refresh"},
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
    request: Request,
    db: Annotated[Session, Depends(get_session)],
) -> User:
    """Extract user from access_token cookie."""
    token = request.cookies.get("access_token")
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
        )
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
        if payload.get("type") != "access":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token type",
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

