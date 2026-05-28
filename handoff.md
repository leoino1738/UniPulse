# UniPulse — Project Handoff

## Overview

UniPulse is an AI-powered study platform for university students built as a capstone project. Students upload course materials (PDFs, slides, recordings, DOCX) and the system generates summaries, practice questions, study notes, lecture timelines with topic breakdowns, and provides AI feedback on draft assignments. An AI tutor chat ties everything together with per-course conversation history.

**Stack:** FastAPI + PostgreSQL + Redis + RQ worker (backend) · React 18 + Vite + TypeScript + Tailwind (frontend) · DigitalOcean Spaces for object storage · Claude API for all AI calls · Docker Compose for local dev.

**Architecture:** Strict three-layer — Router → Service → Model. Routers never touch the DB directly. AI work goes through `services/ai/` with shared caching and structured logging. Long-running content processing (parse → chunk → summarise) runs async via Redis + RQ.

---

## What Has Been Built

### Backend (FastAPI) — 11 routers, ~55 endpoints

| Router | Prefix | Key endpoints |
|---|---|---|
| auth | `/api/auth` | register, login, refresh, Google OAuth, logout, /me (GET/PATCH), avatar upload, change-password, delete account, forgot/reset password, verify email, resend verification |
| courses | `/api/courses` | POST /, GET /, GET /{id}, POST /{id}/units |
| content | `/api/content` | POST /upload (multipart), GET /{id}/status, GET /course/{id}, GET /{id}/summary, GET /{id}/topics, GET /{id}/transcript |
| study | `/api/study` | POST /questions/generate, POST /questions/attempt, GET /questions/attempts/{course_id}, GET /questions/{course_id} |
| feedback | `/api/feedback` | POST /submit (multipart), GET /all, GET /{submission_id}, GET /history/{course_id} |
| tutor | `/api/tutor` | POST /chat, GET /sessions, GET /sessions/{id}, POST /sessions, DELETE /sessions/{id} |
| notes | `/api/notes` | POST /generate, GET /all, GET /course/{course_id}, PATCH /{material_id}, POST /{material_id}/reset |
| dashboard | `/api/dashboard` | GET /stats (score_trend, avg_score, weak_topics, streak, total_submissions) |
| goals | `/api/goals` | GET /, POST /, PATCH /{goal_id}, DELETE /{goal_id} |
| calendar | `/api/calendar` | GET /, POST /, DELETE /{event_id} *(edit endpoint not yet implemented)* |
| queue | `/api/queue` | Internal — RQ job status polling |

### Database Models

`User`, `Course`, `Enrollment`, `CourseUnit`, `CourseMaterial`, `Summary`, `Chunk`, `Transcript`, `TranscriptSegment`, `Topic`, `QuestionSet`, `GeneratedQuestion`, `UserAttempt`, `AssignmentSubmission`, `AssignmentFeedback`, `FeedbackCriteriaScore`, `TutorChatSession`, `TutorChatMessage`, `StudyGoal`, `CalendarEvent`, `EmailVerificationToken`, `PasswordResetToken`.

Key recent additions:
- `Summary.user_content` + `Summary.updated_at` — for editable user-saved notes
- `GeneratedQuestion.set_id` / `unit` / `created_at` — added in `0abb96fa5beb`
- `assignment_feedback.strengths` / `improvements` / `next_steps` — JSON columns for richer rubric feedback
- `MaterialType` enum now includes `DOCX`

### Content Processing Pipeline

- `pdf_parser.py` — PDF text extraction
- `slide_parser.py` — PPTX text + speaker notes (with `[Slide N]` markers)
- `docx_parser.py` — DOCX text extraction
- `audio_transcriber.py` — Whisper transcription with timestamped segments
- `topic_extractor.py` — Identify topic breakdowns from transcripts (drives lecture timeline)
- `chunker.py` — Split extracted text into titled topic chunks
- `orchestrator.py` — Coordinates: parse → chunk → transcript/topics → store
- Background processing via Redis + RQ worker (`workers/processing_worker.py`)
- Storage on DigitalOcean Spaces (`storage_service.py`)

### AI Services (Claude)

- `base_ai_service.py` — Shared Claude wrapper, prompt loading, structured response handling
- `cache.py` — Redis caching (24h TTL keyed by material + params)
- `ai_logger.py` — JSON logging (tokens, latency, model) for every call
- `question_generator.py` — MCQ / short-answer / essay generation
- `notes_generator.py` — Structured note generation with sections + key concepts
- `feedback_generator.py` — Rubric-based assignment marking with strengths/improvements/next_steps
- `answer_scorer.py` — Grades user answers (long-answer/essay scoring)

Prompts live in `services/ai/system_prompts/`.

### Infrastructure

- Alembic migrations (current head: `a7b3c2d1e9f4_reconcile_schema_drift`)
- JWT auth with dual httpOnly cookies (access 2h, refresh 30d) + Google OAuth via authlib
- SMTP email via fastapi-mail + Gmail App Password (verification, password reset)
- Avatar storage on DigitalOcean Spaces (`avatars/{user_id}/`)
- Docker Compose: `api`, `worker`, `db` (Postgres 17), `redis` (Redis 7), `frontend`

### Tests

- Routers: auth, courses, content, tutor, feedback, upload
- Services: PDF parser, chunker, processing pipeline, question schemas, storage, course service, content chunking
- Models: question models
- Integration: notes editing, attempt history, feedback, transcription
- Workers: RQ queue smoke tests

---

### Frontend (React + Vite + Tailwind)

**Pages** (most are wired to real APIs)

| Page | Route | Status |
|---|---|---|
| Landing | `/` | Static marketing |
| Pricing | `/pricing` | Static |
| Auth | `/auth` | Email+password + Google OAuth |
| Auth Callback | `/auth/callback` | OAuth redirect handler |
| Forgot / Reset Password | `/forgot-password`, `/reset-password` | Token-based reset flow |
| Verify Email | `/verify-email` | Token-based verification |
| Dashboard | `/dashboard` | Real KPIs (score trend, weak topics, streak, goals) |
| Classes | `/classes` | List courses + materials |
| Class Detail | `/classes/:courseCode` | Units + materials in course |
| Library | `/library` | All materials across courses |
| Materials | `/materials` | Processing status polling page |
| Practice Questions | `/practice` | Generate + attempt + PastSets from real history |
| Quizzes | `/quizzes` | Question history per course |
| Notes | `/notes` | Generate + edit + save + reset, AI panel for summary/key points |
| AI Tutor | `/ai-tutor` | Persistent chat sessions, deletion, image attachments (temp) |
| Mark Assignments | `/mark-assignments` | Submit + rubric feedback + strengths/improvements/next_steps |
| Calendar | `/calendar` | Monthly view + create/delete events |
| Profile | `/profile` | Edit profile, avatar, password, delete account |
| Settings | `/settings` | Redirects to /profile |
| Lecture Timeline | embedded | Topic timeline + transcript playback for recordings |

**Components**

`AppTopBar`, `AppSidebar`, `Navbar`, `Footer`, `FileUpload`, `CourseModulesPanel`, `ProcessingStatusBadge`, `ProtectedRoute`, `MathRenderer`, `LectureTimeline`.

**Hooks**

`useCourses`, `useProcessingStatus` (polls material status every 4s, stops on terminal state).

**Services**

`auth-service.ts`, `course-service.ts`, `content-service.ts`, `notes-service.ts`, `tutor-service.ts`.

**Contexts**

- `AuthContext` — global auth state and token management.
- `SidebarDrawerContext` — global mobile-drawer state for `AppSidebar` + lightweight overlay coordinator. Exposes `registerOverlay(id, close)` / `closeOthers(id)` so opening any drawer/dropdown auto-closes the others (mobile UX: one overlay at a time). Five registered surfaces: `app-sidebar`, `topbar-menu`, `topbar-avatar`, `notes-list`, `notes-ai`, `ai-tutor-history`.

**Responsive design system** (rounds 0–9)

- Content-driven Tailwind breakpoints in `tailwind.config.js`: `sm=640`, `md=900`, `lg=1180`, `xl=1400` (shifted up from defaults because the app's content density cramps at the stock 768/1024).
- Identity vocabulary captured in `tasks/identity.md` — brand palette (`#023e8a` lead, `#03045E` deep navy), Inter weight-heavy type ramp, ease-out-expo motion @ 150/200ms, `rounded-lg`/`rounded-xl`/`rounded-2xl` radius ladder.
- AppSidebar collapses to a translate-x drawer below `md`. AppTopBar tabs collapse to a "Menu" dropdown below `lg`. Notes page goes editor-only → editor+list → full 3-column as viewport widens. AI tutor chat history is an inline width-collapse at `lg+` and a no-backdrop translate-x overlay at `<lg`.

---

## What's Recently Landed (since the prior handoff was deleted)

- **Responsive design pass (rounds 0–9, `feature/ux-polish`)** — full mobile/tablet support from 375px up. Custom Tailwind screens (`md=900`, `lg=1180`, `xl=1400`). AppSidebar drawer + hamburger; AppTopBar tabs → Menu dropdown below `lg`. Notes page reflows from 3-column inline to drawer-based at narrow widths. AI tutor chat history is a no-backdrop overlay on mobile (doesn't push chat sideways). Practice Questions' page-local sidebar swapped for the global `AppSidebar`. Five-overlay mutual-exclusion coordinator on `SidebarDrawerContext`. Dashboard grids, Classes card grid, page-title type ramp, touch-target bumps (≥44px), `max-w-prose` on note editor. Identity captured in `tasks/identity.md`; per-round detail in `tasks/changelog.md`.
- Notes editing — user_content column, PATCH/reset endpoints, full notes-page rewrite with Save/Regenerate
- Attempt history — `GET /api/study/questions/attempts/{course_id}` + wired PastSets
- Lecture timeline UI — topics, transcript, executive summary; file type labels; transcript segment filter
- Tutor chat — persistent sessions across reloads, session deletion, animated drawer, temp image attachments
- Long-answer / essay question generation + scoring fixes
- DOCX handling in upload pipeline
- File upload pipeline fix
- Schema drift reconciliation (`a7b3c2d1e9f4`) — idempotent catch-up for `course_materials`, `assignment_feedback`, `generated_questions`
- Destructive `drop_table('calendar_events')` removed from auto-generated migration `0abb96fa5beb`
- Dashboard wire-up — real score trend, weak topics, streak, time-aware greeting

---

## What's Still Missing (per the capstone spec)

### Module 5 — Exam Study Mode (not started)
- `ExamConfig` + `ExamSection` models do not exist
- No exam-paper assembly from course materials
- No timed exam UI
- No multi-paper generation from a single config

### Module 4 — Assignment Feedback Engine (partial)
- Done: Rubric scoring, strengths/improvements/next_steps
- Missing: Inline passage highlighting with hover tooltips (blocked — needs `FeedbackHighlight` schema and AI prompt support)

### Cross-cutting gaps
- **Flashcards** — not started (spec stretch goal)
- **Spaced repetition** — not started
- **Leaderboard** — not started
- **Notifications system** — bell icon hardcoded; no model or endpoints
- **Calendar edit** — only create/delete; no PATCH endpoint
- **Material delete / re-process** — no endpoints or UI
- **Material detail view** — can't view extracted text / transcript content directly
- **CI/CD** — `feature/ci-pipeline` branch exists but not merged
- **Staging deploy** — DigitalOcean env set up but not live
- **E2E tests** — only unit/integration; no Playwright
- ~~**Mobile responsive** — desktop-only layout~~ ✅ Landed in `feature/ux-polish` (rounds 0–9). Pending merge to develop. Not yet hardware-validated on iOS Safari / Android Chrome — real-device QA still to do.

---

## Database Migrations

After pulling the latest code:

```bash
docker compose exec api alembic upgrade head
```

Current head is `a7b3c2d1e9f4_reconcile_schema_drift`. This migration uses `ADD COLUMN IF NOT EXISTS` for `course_materials.created_at/updated_at`, `assignment_feedback.strengths/improvements/next_steps`, and `generated_questions.set_id/unit/created_at` — safe to run against any database whether columns were previously added by hand or not.

Earlier auto-generated migration `0abb96fa5beb` originally contained a destructive `drop_table('calendar_events')`. The destructive op has been removed; the migration now only does its real job of adding columns to `generated_questions`. Calendar data is safe.

If `alembic current` shows a revision the team doesn't recognise, contact the repo lead before forcing changes — never hand-patch columns into Postgres without a migration.

---

## Architecture Quick Reference

```
UniPulse/
├── backend/
│   ├── app/
│   │   ├── routers/          # auth, courses, content, study, feedback, tutor,
│   │   │                     # notes, dashboard, goals, calendar, queue
│   │   ├── models/           # SQLModel DB models
│   │   ├── schemas/          # Pydantic request/response schemas
│   │   ├── services/
│   │   │   ├── ai/           # Claude wrappers, caching, logging, prompts
│   │   │   └── content_pipeline/  # parse → chunk → transcript → topics → store
│   │   ├── workers/          # RQ processing worker
│   │   ├── migrations/       # Alembic versions
│   │   ├── tests/            # pytest
│   │   └── main.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── pages/            # ~20 route-level page components
│   │   ├── components/       # AppTopBar, FileUpload, LectureTimeline, etc.
│   │   ├── hooks/            # useCourses, useProcessingStatus
│   │   ├── services/         # API client functions
│   │   └── contexts/         # AuthContext
│   └── vite.config.ts
└── docker-compose.yml
```

## Team Ownership

| Area | Owner |
|---|---|
| Auth + backend architecture | Saai |
| Content pipeline (Whisper, parsing, chunking) | Lwin |
| AI question generation + feedback | Tvisha |
| File upload UI + class detail UI | Alit |
| Frontend pages + API wiring + notes editing | Leo |

## Running Locally

```bash
# Start all services
docker compose up -d

# Apply migrations
docker compose exec api alembic upgrade head

# Frontend dev server (hot reload)
cd frontend && npm run dev

# Run backend tests
docker compose exec api python -m pytest tests/ -v

# Rebuild after dependency changes
docker compose build api && docker compose up -d api
```

## Branch Workflow

- Base branch: `develop` (integration)
- `main` is protected, PRs to `main` require approval + passing CI
- Feature branches off `develop`: `feature/<topic>`
- Open PR to `develop` via `gh pr create --base develop --head feature/<topic>`
- Squash merges preferred to keep history clean

Current active branches:
- `feature/ux-polish` (current — UX/UI work)
- `feature/note-editing` (merged into develop)
- `feature/ci-pipeline` (not yet merged)
- plus several historical feature branches
