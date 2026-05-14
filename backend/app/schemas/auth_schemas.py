from pydantic import BaseModel, EmailStr, field_validator


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    name: str
    university: str | None = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenPair(BaseModel):
    """Internal model — never sent to client directly."""

    access_token: str
    refresh_token: str


class UserResponse(BaseModel):
    id: int
    email: str
    name: str
    university: str | None
    role: str
    avatar_url: str | None = None
    is_verified: bool = False
    student_id: str | None = None


class AuthResponse(BaseModel):
    """Returned to client after login/register. Tokens are in httpOnly cookies."""

    message: str
    user: UserResponse


class UpdateProfileRequest(BaseModel):
    name: str | None = None
    email: EmailStr | None = None
    university: str | None = None
    student_id: str | None = None


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

    @field_validator("new_password")
    @classmethod
    def password_min_length(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str

    @field_validator("new_password")
    @classmethod
    def password_min_length(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v
