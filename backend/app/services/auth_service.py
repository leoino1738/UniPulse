import hashlib
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import Annotated

import bcrypt
import jwt
from fastapi import Depends, HTTPException, Request, UploadFile, status
from sqlmodel import Session, select

from config import settings
from models.base import get_session
from models.calendar import CalendarEvent
from models.content import Chunk, CourseMaterial, Summary, Topic, Transcript, TranscriptSegment
from models.course import Course
from models.email_verification_token import EmailVerificationToken
from models.enrollment import Enrollment
from models.password_reset_token import PasswordResetToken
from models.question import GeneratedQuestion, QuestionSet, UserAttempt
from models.submission import AssignmentFeedback, AssignmentSubmission, FeedbackCriteriaScore
from models.user import User
from schemas.auth_schemas import (
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
    TokenPair,
    UpdateProfileRequest,
)
from services import email_service

ALLOWED_AVATAR_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
MAX_AVATAR_BYTES = 5 * 1024 * 1024  # 5 MB


def _sha256(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


class AuthService:
    def __init__(self, db: Session):
        self.db = db

    def get_user(self, user_id: int) -> User:
        """Re-fetch a user bound to this service's session."""
        user = self.db.get(User, user_id)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="User not found"
            )
        return user

    # ── Existing methods ───────────────────────────────────────────────────────

    def find_or_create_oauth_user(self, email: str, name: str, provider: str) -> tuple[User, TokenPair]:
        user = self.db.exec(select(User).where(User.email == email)).first()
        if not user:
            user = User(
                email=email,
                name=name,
                password_hash="oauth",
                is_verified=True,  # OAuth emails are pre-verified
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

    # ── New profile methods ────────────────────────────────────────────────────

    def update_profile(self, user: User, request: UpdateProfileRequest) -> User:
        email_changed = request.email and request.email != user.email
        if request.name is not None:
            user.name = request.name
        if request.email is not None:
            existing = self.db.exec(select(User).where(User.email == request.email)).first()
            if existing and existing.id != user.id:
                raise HTTPException(status_code=400, detail="Email already in use")
            user.email = request.email
        if request.university is not None:
            user.university = request.university
        if request.student_id is not None:
            user.student_id = request.student_id
        if email_changed:
            user.is_verified = False
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user

    def change_password(self, user: User, request: ChangePasswordRequest) -> None:
        if user.password_hash == "oauth":
            raise HTTPException(
                status_code=400,
                detail="This account uses Google login. Use 'Set a password' to add a password.",
            )
        if not bcrypt.checkpw(request.current_password.encode(), user.password_hash.encode()):
            raise HTTPException(status_code=400, detail="Current password is incorrect")
        user.password_hash = bcrypt.hashpw(request.new_password.encode(), bcrypt.gensalt()).decode()
        self.db.add(user)
        self.db.commit()

    async def upload_avatar(self, user: User, file: UploadFile) -> str:
        if file.content_type not in ALLOWED_AVATAR_TYPES:
            raise HTTPException(status_code=400, detail="Avatar must be a JPEG, PNG, WebP, or GIF image")
        file_bytes = await file.read()
        if len(file_bytes) > MAX_AVATAR_BYTES:
            raise HTTPException(status_code=400, detail="Avatar must be smaller than 5 MB")

        from services.storage_service import StorageService
        ext = file.filename.rsplit(".", 1)[-1] if file.filename and "." in file.filename else "jpg"
        key = f"avatars/{user.id}/{uuid.uuid4()}.{ext}"
        storage = StorageService()
        # Upload with public-read ACL so the URL is directly accessible
        storage.client.put_object(
            Bucket=storage.bucket,
            Key=key,
            Body=file_bytes,
            ContentType=file.content_type,
            ACL="public-read",
        )
        avatar_url = f"{settings.SPACES_ENDPOINT}/{storage.bucket}/{key}"
        user.avatar_url = avatar_url
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return avatar_url

    def delete_account(self, user: User) -> None:
        uid = user.id

        # User's own submissions (children first)
        for sub in self.db.exec(select(AssignmentSubmission).where(AssignmentSubmission.user_id == uid)).all():
            fb = self.db.exec(select(AssignmentFeedback).where(AssignmentFeedback.submission_id == sub.id)).first()
            if fb:
                for score in self.db.exec(select(FeedbackCriteriaScore).where(FeedbackCriteriaScore.feedback_id == fb.id)).all():
                    self.db.delete(score)
                self.db.delete(fb)
            self.db.delete(sub)

        for r in self.db.exec(select(UserAttempt).where(UserAttempt.user_id == uid)).all():
            self.db.delete(r)
        for r in self.db.exec(select(CalendarEvent).where(CalendarEvent.user_id == uid)).all():
            self.db.delete(r)
        for r in self.db.exec(select(Enrollment).where(Enrollment.user_id == uid)).all():
            self.db.delete(r)

        # Courses owned by user — cascade all content including other users' data
        for course in self.db.exec(select(Course).where(Course.owner_id == uid)).all():
            cid = course.id
            for mat in self.db.exec(select(CourseMaterial).where(CourseMaterial.course_id == cid)).all():
                mid = mat.id
                for gq in self.db.exec(select(GeneratedQuestion).where(GeneratedQuestion.source_material_id == mid)).all():
                    for ua in self.db.exec(select(UserAttempt).where(UserAttempt.question_id == gq.id)).all():
                        self.db.delete(ua)
                    self.db.delete(gq)
                for r in self.db.exec(select(Transcript).where(Transcript.material_id == mid)).all():
                    self.db.delete(r)
                for r in self.db.exec(select(TranscriptSegment).where(TranscriptSegment.material_id == mid)).all():
                    self.db.delete(r)
                for r in self.db.exec(select(Topic).where(Topic.material_id == mid)).all():
                    self.db.delete(r)
                for r in self.db.exec(select(Summary).where(Summary.material_id == mid)).all():
                    self.db.delete(r)
                for r in self.db.exec(select(Chunk).where(Chunk.material_id == mid)).all():
                    self.db.delete(r)
                self.db.delete(mat)
            for r in self.db.exec(select(QuestionSet).where(QuestionSet.course_id == cid)).all():
                self.db.delete(r)
            for r in self.db.exec(select(GeneratedQuestion).where(GeneratedQuestion.course_id == cid)).all():
                self.db.delete(r)
            for sub in self.db.exec(select(AssignmentSubmission).where(AssignmentSubmission.course_id == cid)).all():
                fb = self.db.exec(select(AssignmentFeedback).where(AssignmentFeedback.submission_id == sub.id)).first()
                if fb:
                    for score in self.db.exec(select(FeedbackCriteriaScore).where(FeedbackCriteriaScore.feedback_id == fb.id)).all():
                        self.db.delete(score)
                    self.db.delete(fb)
                self.db.delete(sub)
            for r in self.db.exec(select(Enrollment).where(Enrollment.course_id == cid)).all():
                self.db.delete(r)
            for r in self.db.exec(select(CalendarEvent).where(CalendarEvent.course_id == cid)).all():
                self.db.delete(r)
            self.db.delete(course)

        for t in self.db.exec(select(EmailVerificationToken).where(EmailVerificationToken.user_id == uid)).all():
            self.db.delete(t)
        for t in self.db.exec(select(PasswordResetToken).where(PasswordResetToken.user_id == uid)).all():
            self.db.delete(t)

        self.db.delete(user)
        self.db.commit()

    # ── Password reset ─────────────────────────────────────────────────────────

    async def initiate_password_reset(self, request: ForgotPasswordRequest) -> None:
        user = self.db.exec(select(User).where(User.email == request.email)).first()
        if not user or not user.is_active:
            return  # Silent — no user enumeration

        # Delete all existing tokens for this user
        existing = self.db.exec(
            select(PasswordResetToken).where(PasswordResetToken.user_id == user.id)
        ).all()
        for t in existing:
            self.db.delete(t)
        self.db.commit()

        token = secrets.token_urlsafe(32)
        record = PasswordResetToken(
            user_id=user.id,
            token_hash=_sha256(token),
            expires_at=datetime.now(timezone.utc) + timedelta(hours=1),
        )
        self.db.add(record)
        self.db.commit()

        await email_service.send_password_reset_email(user.email, user.name, token)

    def complete_password_reset(self, request: ResetPasswordRequest) -> None:
        token_hash = _sha256(request.token)
        record = self.db.exec(
            select(PasswordResetToken).where(PasswordResetToken.token_hash == token_hash)
        ).first()
        if not record or record.used:
            raise HTTPException(status_code=400, detail="Invalid or expired reset token")
        if record.expires_at.replace(tzinfo=timezone.utc) < datetime.now(timezone.utc):
            raise HTTPException(status_code=400, detail="Reset token has expired")

        user = self.db.get(User, record.user_id)
        if not user or not user.is_active:
            raise HTTPException(status_code=400, detail="User not found")

        user.password_hash = bcrypt.hashpw(request.new_password.encode(), bcrypt.gensalt()).decode()
        record.used = True
        self.db.add(user)
        self.db.add(record)
        self.db.commit()

    # ── Email verification ─────────────────────────────────────────────────────

    async def send_verification_email(self, user: User) -> None:
        # Delete all existing verification tokens for this user
        existing = self.db.exec(
            select(EmailVerificationToken).where(EmailVerificationToken.user_id == user.id)
        ).all()
        for t in existing:
            self.db.delete(t)
        self.db.commit()

        token = secrets.token_urlsafe(32)
        record = EmailVerificationToken(
            user_id=user.id,
            token_hash=_sha256(token),
            expires_at=datetime.now(timezone.utc) + timedelta(hours=24),
        )
        self.db.add(record)
        self.db.commit()

        await email_service.send_verification_email(user.email, user.name, token)

    def verify_email(self, token: str) -> None:
        token_hash = _sha256(token)
        record = self.db.exec(
            select(EmailVerificationToken).where(EmailVerificationToken.token_hash == token_hash)
        ).first()
        if not record:
            raise HTTPException(status_code=400, detail="Invalid verification token")
        if record.expires_at.replace(tzinfo=timezone.utc) < datetime.now(timezone.utc):
            raise HTTPException(status_code=400, detail="Verification token has expired")

        user = self.db.get(User, record.user_id)
        if not user:
            raise HTTPException(status_code=400, detail="User not found")

        user.is_verified = True
        self.db.delete(record)
        self.db.add(user)
        self.db.commit()

    # ── Token helpers ──────────────────────────────────────────────────────────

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
