from fastapi_mail import FastMail, MessageSchema, ConnectionConfig, MessageType

from config import settings


def _get_mail_config() -> ConnectionConfig:
    return ConnectionConfig(
        MAIL_USERNAME=settings.SMTP_USER,
        MAIL_PASSWORD=settings.SMTP_PASSWORD,
        MAIL_FROM=settings.SMTP_FROM,
        MAIL_PORT=settings.SMTP_PORT,
        MAIL_SERVER=settings.SMTP_HOST,
        MAIL_STARTTLS=True,
        MAIL_SSL_TLS=False,
        USE_CREDENTIALS=True,
    )


async def send_verification_email(to_email: str, name: str, token: str) -> None:
    verify_url = f"{settings.FRONTEND_URL}/verify-email?token={token}"
    body = f"""
    <p>Hi {name},</p>
    <p>Thanks for signing up for UniPulse! Please verify your email address by clicking the link below:</p>
    <p><a href="{verify_url}">{verify_url}</a></p>
    <p>This link expires in 24 hours.</p>
    <p>If you didn't create an account, you can safely ignore this email.</p>
    """
    message = MessageSchema(
        subject="Verify your UniPulse email address",
        recipients=[to_email],
        body=body,
        subtype=MessageType.html,
    )
    await FastMail(_get_mail_config()).send_message(message)


async def send_password_reset_email(to_email: str, name: str, token: str) -> None:
    reset_url = f"{settings.FRONTEND_URL}/reset-password?token={token}"
    body = f"""
    <p>Hi {name},</p>
    <p>We received a request to reset your UniPulse password. Click the link below to set a new one:</p>
    <p><a href="{reset_url}">{reset_url}</a></p>
    <p>This link expires in 1 hour. If you didn't request a password reset, you can safely ignore this email.</p>
    """
    message = MessageSchema(
        subject="Reset your UniPulse password",
        recipients=[to_email],
        body=body,
        subtype=MessageType.html,
    )
    await FastMail(_get_mail_config()).send_message(message)
