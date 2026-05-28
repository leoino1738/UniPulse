import sys
import os

# Add the app root (/app in Docker, backend/app locally) to sys.path so that
# flat imports like "from models.user import User" resolve correctly.
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from logging.config import fileConfig

from sqlalchemy import engine_from_config, pool
from sqlmodel import SQLModel
from alembic import context

# ── Import all models so Alembic can detect their tables ─────────────────────
# Every SQLModel table= True class must be imported here.
# If a model is missing, Alembic won't know the table exists and won't generate
# the correct CREATE TABLE statements.
from models.user import User
from models.course import Course, CourseUnit
from models.content import CourseMaterial, Transcript, Summary
from models.enrollment import Enrollment
from models.question import GeneratedQuestion, UserAttempt
from models.submission import AssignmentSubmission, AssignmentFeedback, FeedbackCriteriaScore
from models.tutor import TutorChatMessage, TutorChatSession
from models.password_reset_token import PasswordResetToken
from models.email_verification_token import EmailVerificationToken
from models.exam import ExamConfig, ExamSection, GeneratedExamPaper

# ── App settings (reads DATABASE_URL from .env) ───────────────────────────────
from config import settings

# ── Alembic Config object (provides access to values in alembic.ini) ──────────
config = context.config

# Set DATABASE_URL dynamically so it's never hardcoded in alembic.ini
config.set_main_option("sqlalchemy.url", settings.DATABASE_URL)

# Set up Python logging from the alembic.ini [loggers] section
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# SQLModel.metadata contains all table definitions from the imported models
target_metadata = SQLModel.metadata


def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode (generates SQL without a live DB connection).

    Useful for reviewing what SQL would be executed, or deploying to environments
    where you can't connect directly to the DB.
    """
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode (connects to the DB and applies changes directly)."""
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
        )

        with context.begin_transaction():
            context.run_migrations()


# Alembic calls this file as a script — pick offline or online mode
if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
