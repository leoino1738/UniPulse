import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import settings

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
from middleware.auth_middleware import AutoRefreshMiddleware
from models.base import create_db_and_tables
from routers import auth, courses, content, queue, study, feedback, calendar, tutor, goals, dashboard, exam, notes, flashcards

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events."""
    create_db_and_tables()
    yield


from db_migrations import run_migrations
run_migrations()

app = FastAPI(
    title="UniPulse",
    description="AI-powered university study assistant",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# Auto-refresh: if access token expired but refresh token valid, issue new access token
app.add_middleware(AutoRefreshMiddleware)

# Routers
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(courses.router, prefix="/api/courses", tags=["courses"])
app.include_router(content.router, prefix="/api/content", tags=["content"])
app.include_router(study.router, prefix="/api/study", tags=["study"])
app.include_router(feedback.router, prefix="/api/feedback", tags=["feedback"])
app.include_router(queue.router, prefix="/api/queue", tags=["queue"])
app.include_router(calendar.router, prefix="/api/calendar", tags=["calendar"])
app.include_router(tutor.router, prefix="/api/tutor", tags=["tutor"])
app.include_router(goals.router, prefix="/api/goals", tags=["goals"])
app.include_router(dashboard.router, prefix="/api/dashboard", tags=["dashboard"])
app.include_router(exam.router, prefix="/api/exams", tags=["exam"])
app.include_router(flashcards.router, prefix="/api/flashcards", tags=["flashcards"])
app.include_router(notes.router, prefix="/api/notes", tags=["notes"])

@app.get("/health", tags=["health"])
async def health_check():
    return {"status": "ok", "version": app.version}
