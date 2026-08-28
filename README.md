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
├── backend/
│   ├── app/              # FastAPI source (main.py, routers/, services/, models/)
│   ├── tests/            # pytest test suite
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/             # React + TypeScript + Vite + Tailwind
├── docker-compose.yml
├── .env.example
└── tasks/                # Sprint plans, changelogs, lessons
```

## Local Development

### Option 1: Docker (recommended)
Runs Postgres, Redis, FastAPI, and the RQ worker all together.

> **Before running:** stop any local Postgres (port 5432) or Redis (port 6379) instances to avoid port conflicts.

```bash
cp .env.example .env          # fill in real secrets if needed
docker compose up --build     # first run builds the image
docker compose up             # subsequent runs (no rebuild needed unless deps change)
```

- API: http://localhost:8000
- Docs: http://localhost:8000/docs
- Health: http://localhost:8000/health

Wipe the database volume: `docker compose down -v`

### Option 2: Local (no Docker)
You'll need Postgres and Redis running locally. Then:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate     # Windows: .venv\Scripts\activate
pip install -r requirements.txt

# Must run from backend/app/ so flat imports (from config import settings, etc.) resolve
cd app
uvicorn main:app --reload
```

### Frontend (always runs separately)
```bash
cd frontend
npm install
npm run dev    # http://localhost:3000
```

## Links

- **GitHub repository:** https://github.com/LegendaryTvish/UniPulse (branch: `main`)
- **Deployed app:** _Staging deployment is currently offline pending renewal of DigitalOcean
  credits (see Deployment section of the project report). The identical stack has been
  verified locally via `docker compose up --build`. Once credits are restored, the
  deployment runbook in the project report describes the one-command redeploy
  (`docker compose up -d --build` on the droplet, schema self-initialises on startup)._
- **Temporary VPS** http://209.38.28.117:3000/ available till 1st August, hosting the web app
  on DigitalOcean Droplet for demonstration purposes and Spaces for file storage and management

## Contributors

Built by a team of five as an RMIT capstone project.

| Name | GitHub | Primary areas |
|---|---|---|
| Alit | [@GedeAlitBagusArbawa](https://github.com/GedeAlitBagusArbawa) | Alembic migrations · File upload UI · Class detail UI |
| Frandom Leo Inovejas | [@leoino1738](https://github.com/leoino1738 and https://github.com/leoinovejas) | Testing & CI/CD · Docker & Compose · Frontend pages + API wiring · Notes editing |
| Lwin Ko | [@leonk0](https://github.com/leonk0) | Content pipeline — Whisper transcription, parsing, chunking |
| Saaivignesh | [@Saaivignesh1](https://github.com/Saaivignesh1) | Auth · Backend architecture · Data models |
| Tvisha Purswani | [@LegendaryTvish](https://github.com/LegendaryTvish) | AI question generation · Feedback engine · Exam mode · Config |

## Release Notes

**Current release: v1.0 (Capstone submission)**

UniPulse is feature-complete for the capstone scope: students can upload lecture
recordings and course materials, receive AI-generated notes/flashcards/practice
questions, get rubric-scored feedback on assignments, and generate + sit + auto-mark
full mock exams. All 13 API routers are live and covered by 267 automated tests
(81.2% line coverage). Known limitations (rate limiting, HTTPS termination, two
test-coverage gaps) are documented in the Cybersecurity and Testing sections of the
project report.

## Changelog

### Sprint 7-8 — Stability & data integrity
- Fixed question-generation count bug: requested question counts now distributed
  correctly across content chunks (was previously clamped to 3-5 regardless of input)
- Added `db_migrations.py`: idempotent startup migration runner that auto-applies
  missing columns and one-time data fixes across all team environments
- Normalised mixed-scale assignment scores (legacy 0-100 data vs new 1-10 validator)
  to a single consistent 0-10 scale

### Sprint 5-6 — Flashcards & UI fixes
- New feature: AI-generated flashcards from course notes, with flip-card study mode
- Fixed Mark Assignments score display (removed seven incorrect ×10 multiplications;
  trend chart now correctly scaled 0-100)
- Fixed Quizzes page: removed stale auto-loaded question sets, added versioned
  session persistence and proper "Create Quiz" flow
- Added multiple-choice support to Practice Questions format options

### Sprint 4-5 — Exam study mode
- New feature: exam configuration, paper generation, and AI auto-marking
  - Paper assembly weighted by topic coverage from lecture content
  - Type-specific question generation (MC via gpt-4o-mini, essays via gpt-4o)
  - Three-strategy marking: instant MC matching, partial-credit short answer,
    rubric-scored essays
  - Multiple papers per config with zero question overlap
- New marking results UI: score breakdown, per-question feedback, model answers

### Sprint 1-3 — Core platform
- Lecture import pipeline: upload → transcribe (Whisper) → topic extraction → summary
- Practice question generation from slides/PDFs
- Assignment feedback engine with rubric-based scoring (argument, structure,
  evidence, clarity)
- Authentication (email/password + Google OAuth), courses, calendar, dashboard

