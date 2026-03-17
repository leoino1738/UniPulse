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



