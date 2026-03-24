from pydantic import BaseModel, EmailStr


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


class AuthResponse(BaseModel):
    """Returned to client after login/register. Tokens are in httpOnly cookies."""

    message: str
    user: UserResponse
