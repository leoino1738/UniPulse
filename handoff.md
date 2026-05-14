# UniPulse — Project Handoff

## Overview

UniPulse is an AI-powered study platform for university students. It processes uploaded course materials (PDFs, slides, recordings) and uses them to generate questions, provide AI feedback on assignments, and support exam preparation. The stack is FastAPI + PostgreSQL + Redis (backend) and React + Vite + Tailwind (frontend), containerised with Docker Compose.

---

## What Has Been Built

### Backend (FastAPI)

**API Routers — 7 total**

| Router | Prefix | Key endpoints |
|---|---|---|
| auth | `/api/auth` | Register, login (email+password), Google OAuth, logout, current user |
| courses | `/api/courses` | List, create, get detail, units CRUD |
| content | `/api/content` | Upload file, get status, list by course, get single material |
| calendar | `/api/calendar` | List, create, delete calendar events |
| study | `/api/study` | Generate questions, list questions, submit attempt |
| feedback | `/api/feedback` | Submit assignment for AI marking, get feedback |
| queue | `/api/queue` | Internal — enqueue processing jobs |

**Database Models — 8**

`User`, `Course`, `Enrollment`, `CourseMaterial`, `Transcript`, `CalendarEvent`, `GeneratedQuestion`, `Submission`

**Content Processing Pipeline**

- `pdf_parser.py` — extracts text from PDFs
- `slide_parser.py` — extracts text from PPTX with slide markers (`[Slide N]`)
- `audio_transcriber.py` — Whisper API transcription with timestamped segments
- `chunker.py` — splits extracted text into titled topic chunks
- `orchestrator.py` — coordinates the full pipeline: parse → chunk → store
- Processing runs asynchronously via **Redis + RQ worker** (`workers/processing_worker.py`)
- Uploads stored in **DigitalOcean Spaces** via `storage_service.py`

**AI Services (Claude)**

- `question_generator.py` — generates MCQ/short-answer/essay questions from material content
- `question_generation_service.py` — orchestrates DB persistence of generated questions
- `feedback_service.py` — AI feedback engine for submitted assignments (rubric-based)
- `cache.py` — Redis caching for generated questions (24h TTL, key by material+params)
- `ai_logger.py` — structured JSON logging for all AI calls (tokens, latency, model)
- `base_ai_service.py` — shared Claude API client wrapper
- System prompts: `question_gen_system.txt`, `feedback_system.txt`, `summariser_system.txt`

**Infrastructure**

- Alembic migrations (6+), all up to date
- Google OAuth via `authlib`
- Session-based auth with `withCredentials`
- Docker Compose: `api`, `worker`, `db` (PostgreSQL), `redis`

**Tests**

- `tests/routers/` — auth, content, courses, upload router tests
- `tests/services/` — PDF parser, chunker, processing pipeline, question schemas, storage, course service
- `tests/models/` — question model tests

---

### Frontend (React + Vite + Tailwind)

**16 Pages**

| Page | Route | Real data? |
|---|---|---|
| Landing | `/` | N/A |
| Pricing | `/pricing` | N/A |
| Auth | `/auth` | ✓ (email+password + Google OAuth) |
| Auth Callback | `/auth/callback` | ✓ |
| Dashboard | `/dashboard` | ✓ courses, materials, calendar events |
| Classes | `/classes` | ✓ courses from API + materials per course |
| Class Detail | `/classes/:courseCode` | ✓ units + materials |
| Library (My Files) | `/library` | ✓ all courses + all materials |
| AI Tutor | `/ai-tutor` | Static (prompt handoff from dashboard) |
| Calendar | `/calendar` | ✓ full CRUD events |
| Mark Assignments | `/mark-assignments` | Demo data (no backend AI marking wired) |
| Quizzes | `/quizzes` | ✓ question generation + attempt submission |
| Practice Questions | `/practice` | ✓ |
| Profile | `/profile` | N (UI only — save not wired to API yet) |
| Settings | `/settings` | → redirects to `/profile` |
| Materials (status) | `/materials` | ✓ processing status polling |
| Math Test | `/math-test` | Dev sandbox |

**Components**

`AppTopBar` (with authenticated profile dropdown — Your Profile, My Files, Sign Out), `ProcessingStatusBadge`, `ProtectedRoute`, `ProcessingStatus`, `MathRenderer`, `Navbar`, `Footer`

**Hooks**

`useCourses` — fetches all courses on mount  
`useProcessingStatus` — polls material status every 4s, stops on terminal state

**Services**

`course-service.ts` — full API client (courses, materials, calendar, questions, attempts)  
`content-service.ts` — material status polling  
`auth-service.ts` — login, register, logout, current user

---

## What Still Needs to Be Done

The checklist below maps to the UniPulse specification modules and sprint deliverables.

---

### Module 1 — User Management

- [x] Email + password registration and login
- [x] Session-based auth with protected routes
- [x] Google OAuth login
- [x] **User profile page** — page at `/profile`, navbar avatar dropdown (Your Profile, My Files, Sign Out); edit form UI complete
- [x] **Email verification** on registration — sends link on register; `/verify-email?token=` page; resend endpoint
- [x] **Password reset** flow — `/forgot-password` page → email link → `/reset-password?token=` page
- [x] User avatar upload + storage — Upload button wired; stored in DigitalOcean Spaces under `avatars/{user_id}/`; displayed on profile
- [x] Profile page wired to real API — save/update name, university, student ID, change password; delete account (hard delete with full FK cascade); email field is read-only
- [x] `student_id` field added to User model and profile form

---

### Module 2 — Content Management

- [x] File upload to DigitalOcean Spaces
- [x] PDF text extraction
- [x] PPTX slide extraction
- [x] Audio transcription via Whisper (with timestamped segments)
- [x] Content chunking into topic units
- [x] Processing status polling (pending → processing → completed/failed)
- [x] Per-course and per-unit material organisation
- [ ] **File upload UI on frontend** — drag-and-drop upload form on library/class detail pages (Alit's task); backend ready, frontend upload button is currently non-functional placeholder
- [ ] **Delete material** — backend endpoint needed + frontend button
- [ ] **Re-process failed material** — retry button for failed items
- [ ] **Material detail view** — view extracted text/transcript content
- [ ] File size and type validation on frontend before upload

---

### Module 3 — AI Study Tools

- [x] AI question generation from material (MCQ, short answer, essay) via Claude
- [x] Question persistence in database
- [x] Answer submission and AI-graded feedback per question
- [x] Response caching (Redis, 24h TTL)
- [x] AI feedback engine (rubric-based) for assignments
- [x] Structured AI logging (tokens, latency, model)
- [ ] **Flashcard generation** — not started; spec requires auto-generated flashcards from material
- [ ] **Study session tracking** — no model or endpoint for tracking study time, sessions completed
- [ ] **Weak topics identification** — dashboard shows static weak topics; needs real data from submission history
- [ ] **AI Tutor chat** — current AI tutor page is a static UI with suggested prompts but no actual conversation/streaming
- [ ] **Summarisation** — `summariser_system.txt` prompt exists but no endpoint or service calling it
- [ ] Mark Assignments page wired to real feedback API (currently all demo data)
- [ ] Question difficulty balancing / adaptive difficulty
- [ ] Practice questions page wired to submission history for wrong-answer repetition

---

### Module 4 — Academic Calendar

- [x] Calendar event model (title, type, date, end_date, all_day, notes, course link)
- [x] Create, list, delete events via API
- [x] Calendar page with monthly view and event display
- [x] Calendar events shown on dashboard sidebar
- [ ] **Edit event** — no update endpoint; user can only delete and recreate
- [ ] **Recurring events** — spec mentions recurring deadline types
- [ ] **Event reminders / notifications** — not started
- [ ] Import from university timetable (stretch goal in spec)

---

### Module 5 — Analytics & Dashboard

- [x] Dashboard layout with course sidebar, hero card, quick actions
- [x] Real courses and materials shown on dashboard
- [x] Calendar events in upcoming deadlines section
- [ ] **Score trend chart with real data** — currently shows static SVG chart; needs aggregated submission scores
- [ ] **Weekly goal tracking** — static progress ring; needs study session data
- [ ] **Leaderboard** — listed in spec, not started at all (no model, no endpoint, no page)
- [ ] **Study streak** — counter shown as static "5" on dashboard; needs real tracking
- [ ] **Per-course analytics** — average score, material coverage, progress over time
- [ ] Notification system (bell icon has hardcoded red dot but no real notifications)

---

### Infrastructure & Quality

- [x] Docker Compose multi-service setup (api, worker, db, redis)
- [x] Alembic migrations
- [x] Basic test suite (routers + services)
- [ ] **Deploy to staging** (DigitalOcean Droplet) — environment set up but not deployed
- [ ] **CI/CD pipeline** — branch exists (`feature/ci-pipeline`) but not merged/active
- [ ] **Responsive design** — app is desktop-only; no mobile/tablet layout (stretch goal)
- [ ] End-to-end tests
- [ ] API rate limiting
- [ ] Error boundary components on frontend
- [ ] Frontend loading/error states on more pages (some pages have no loading indicator)

---

## Architecture Quick Reference

```
UniPulse/
├── backend/
│   ├── app/
│   │   ├── routers/          # auth, courses, content, calendar, study, feedback, queue
│   │   ├── models/           # SQLModel DB models
│   │   ├── schemas/          # Pydantic request/response schemas
│   │   ├── services/
│   │   │   ├── ai/           # Claude wrappers, caching, logging
│   │   │   └── content_pipeline/  # parse → chunk → store
│   │   ├── tests/
│   │   └── main.py
│   ├── alembic/              # DB migrations
│   ├── workers/              # RQ processing worker
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── pages/            # 16 route-level page components
│   │   ├── components/       # AppTopBar, ProcessingStatusBadge, etc.
│   │   ├── hooks/            # useCourses, useProcessingStatus
│   │   ├── services/         # API client functions
│   │   └── contexts/         # AuthContext
│   └── vite.config.ts
└── docker-compose.yml
```

## Key Teammate Ownership

| Area | Owner |
|---|---|
| Auth + backend architecture | Saai |
| Content pipeline (Whisper, chunking) | Lwin |
| AI question generation + feedback | Tvisha |
| File upload UI + class detail | Alit |
| Frontend pages + API wiring | Leo |

## Running Locally

```bash
# Start all services
docker compose up -d

# Apply any new migrations
docker compose exec api alembic upgrade head

# Frontend dev server (hot reload)
cd frontend && npm run dev

# Run backend tests
docker compose exec api python -m pytest tests/ -v

# Rebuild after dependency changes
docker compose build api && docker compose up -d api
```
