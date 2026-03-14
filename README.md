# UniPulse

> AI-powered university study assistant.

UniPulse lets university students upload their course materials — lecture recordings,
slides, PDFs, and tutorial sheets — and transforms them into structured study tools
using AI.

## Features

- **Lecture Recording Import** — Upload audio/video, get timestamped topic breakdowns
- **Slide Deck → Practice Questions** — Auto-generate MC and short-answer questions
- **Tutorial Sheet Converter** — Restructure notes with LaTeX/math support
- **Assignment Feedback Engine** — Scored rubric feedback on argument, structure, evidence, clarity
- **Exam Study Mode** — Generate realistic practice papers from your course content

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python + FastAPI |
| Frontend | React + TypeScript |
| Database | PostgreSQL 17 |
| Cache / Queue | Redis 7 |
| AI | OpenAI API (primary) |
| File Storage | DigitalOcean Spaces (S3-compatible) |
| Deployment | Docker + DigitalOcean |
| CI/CD | GitHub Actions |

## Project Structure
```
unipulse/
├── main.py               # FastAPI entry point
├── config.py             # Environment config
├── models/               # SQLModel database models
├── schemas/              # Pydantic request/response schemas
├── routers/              # HTTP route handlers
├── services/             # Business logic + AI integration
├── workers/              # Background task processors
├── migrations/           # Alembic migrations
├── tests/                # pytest test suite
└── frontend/             # React + TypeScript app
```



