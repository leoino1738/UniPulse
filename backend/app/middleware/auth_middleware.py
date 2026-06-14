import jwt
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

from config import settings

# Routes that don't need auth — skip middleware entirely
PUBLIC_PATHS = {
    "/health",
    "/api/auth/register",
    "/api/auth/login",
    "/api/auth/logout",
    "/docs",
    "/openapi.json",
}


class AutoRefreshMiddleware(BaseHTTPMiddleware):
    """If the access token is expired but the refresh token is valid,
    silently issue a new access token cookie and let the request through."""

    async def dispatch(self, request: Request, call_next) -> Response:
        # Skip public routes
        if request.url.path in PUBLIC_PATHS:
            return await call_next(request)

        access_token = request.cookies.get("access_token")
        refresh_token = request.cookies.get("refresh_token")

        # If access token is valid, just continue
        if access_token and self._is_valid(access_token, expected_type="access"):
            return await call_next(request)

        # Access token missing or expired — try to refresh
        if refresh_token and self._is_valid(refresh_token, expected_type="refresh"):
            payload = self._decode(refresh_token)
            if payload:
                new_access = self._create_access_token(payload["sub"])
                # Inject the new token into the request cookies so
                # get_current_user() picks it up downstream
                request.cookies["access_token"] = new_access

                response = await call_next(request)

                # Set the new access token cookie on the response
                response.set_cookie(
                    key="access_token",
                    value=new_access,
                    httponly=True,
                    secure=settings.APP_ENV != "development",
                    samesite="lax",
                    max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
                    path="/",
                )
                return response

        # Neither token works — let the request through and let
        # get_current_user() raise 401 if the route requires auth
        return await call_next(request)

    def _is_valid(self, token: str, expected_type: str) -> bool:
        payload = self._decode(token)
        return payload is not None and payload.get("type") == expected_type

    def _decode(self, token: str) -> dict | None:
        try:
            return jwt.decode(
                token,
                settings.JWT_SECRET_KEY,
                algorithms=[settings.JWT_ALGORITHM],
            )
        except jwt.PyJWTError:
            return None

    def _create_access_token(self, user_id: str) -> str:
        from datetime import datetime, timedelta, timezone

        expire = datetime.now(timezone.utc) + timedelta(
            minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
        )
        return jwt.encode(
            {"sub": user_id, "exp": expire, "type": "access"},
            settings.JWT_SECRET_KEY,
            algorithm=settings.JWT_ALGORITHM,
        )
