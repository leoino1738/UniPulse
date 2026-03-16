from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # App
    APP_ENV: str = "development"
    DEBUG: bool = True

    # Database
    DATABASE_URL: str

    # Redis
    REDIS_URL: str = "redis://localhost:6379"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    # Auth
    JWT_SECRET_KEY: str = "change-me-in-production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 120       # 2 hours
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    # AI
    OPENAI_API_KEY: str = ""
    ANTHROPIC_API_KEY: str = ""
    GEMINI_API_KEY: str = ""

    # Storage (DigitalOcean Spaces / S3-compatible)
    SPACES_KEY: str = ""
    SPACES_SECRET: str = ""
    SPACES_BUCKET: str = "unipulse"
    SPACES_REGION: str = "syd1"
    SPACES_ENDPOINT: str = "https://syd1.digitaloceanspaces.com"

    # CORS
    CORS_ORIGINS: list[str] = ["http://localhost:3000"]

    #class Config:
    #    env_file = ".env"
    #    env_file_encoding = "utf-8"


settings = Settings()
