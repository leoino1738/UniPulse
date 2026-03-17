# Changelog

## Sprint 1 — Docker Setup & Frontend Scaffold
*Date: 2026-03-17*

### What changed
- Relocated all Python source files from repo root into `backend/app/` using `git mv` (history preserved)
- Created `backend/Dockerfile` — production CMD with no `--reload`
- Created `docker-compose.yml` — dev `api` service overrides CMD with `--reload`; bind mount enables hot-reload
- Created `backend/requirements.txt` with exact pinned versions (`==`) for reproducible installs
- Created `backend/.dockerignore` to exclude venvs and cache from the Docker build context
- Created `.env.example` with Docker infra vars separated from app config vars; added `VITE_API_URL`
- Scaffolded `frontend/` with React+TypeScript+Vite+Tailwind — landing page with API health indicator
- Added `engines` field to `frontend/package.json` (Node >=20.0.0)
- Added local dev instructions section to `README.md`
- Created `tasks/` directory per CLAUDE.md requirement
- Created placeholder `.gitkeep` files in `backend/app/migrations/` (Alit) and `.github/workflows/` (Lwin)

### Why
Sprint 1 assigned task: containerise the app and give the team a working local dev environment to build on.

### Bug fix included in Commit 1
`services/question_service` was missing its `.py` extension. Python cannot import a file without this extension, so `from services.question_service import QuestionService` in `routers/study.py` would fail at startup with `ModuleNotFoundError`. Fixed via `git mv services/question_service backend/app/services/question_service.py`.

### Pre-flight checks performed
- `/health` endpoint: already exists in `main.py` (lines 41-43) — no changes needed
- CORS middleware: already exists in `main.py` (lines 25-31) using `settings.CORS_ORIGINS` — frontend fetch from port 3000 will work
- `__init__.py` files: none exist — project intentionally uses Python 3 namespace packages — nothing to move

### Key decisions
- `--reload` in `docker-compose.yml` `api` command only, not in `Dockerfile CMD` — keeps production image clean
- Exact `==` pins in `requirements.txt` — 5 developers over 14 weeks needs reproducible installs
- `backend/.dockerignore` excludes `.venv/`, `venv/`, `env/` — convention is `backend/.venv/`, never inside `backend/app/`
- `VITE_API_URL` added to `.env.example` — frontend reads this via `import.meta.env.VITE_API_URL`

### Risks / side effects
- Bind mount `./backend/app:/app` is required for `--reload` to pick up file changes. Remove in production.
- Teammates must stop local Postgres/Redis before `docker compose up` to avoid port conflicts on 5432/6379.
- CORS `CORS_ORIGINS=["http://localhost:3000"]` default in `config.py` covers local dev. Production URL needs to be added when deploying.
