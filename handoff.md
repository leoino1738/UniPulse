# UniPulse — Project Handoff

## Overview

UniPulse is an AI-powered study platform for university students built as a capstone project. Students upload course materials (PDFs, slides, recordings, DOCX) and the system generates summaries, practice questions, study notes, lecture timelines with topic breakdowns, full practice exam papers, and AI feedback on draft assignments. An AI tutor chat ties everything together with per-course conversation history.

**Stack:** FastAPI + PostgreSQL + Redis + RQ worker (backend) · React 18 + Vite + TypeScript + Tailwind (frontend) · DigitalOcean Spaces for object storage · OpenAI API for all AI calls (`gpt-4o-mini`, `gpt-4o`, `whisper-1`) · Docker Compose for local dev · GitHub Actions for CI/CD.

**Architecture:** Strict three-layer — Router → Service → Model. Routers never touch the DB directly. AI work goes through `services/ai/` with shared caching and structured logging. Long-running content processing (parse → chunk → summarise → topics) runs async via Redis + RQ.

> **All 5 core spec modules are built and wired end-to-end.** The project is feature-complete on the capstone spec; remaining work is polish, infra, and testing (see "What's Still Missing").

---

## What Has Been Built

### Backend (FastAPI) — 12 routers, ~65 endpoints

| Router | Prefix | Key endpoints |
|---|---|---|
| auth | `/api/auth` | register, login, refresh, Google OAuth, logout, /me (GET/PATCH), avatar upload, change-password, delete account, forgot/reset password, verify email, resend verification |
| courses | `/api/courses` | POST /, GET /, GET /{id}, POST /{id}/units |
| content | `/api/content` | POST /upload (multipart), GET /{id}/status, GET /course/{id}, GET /{id}/summary, GET /{id}/topics, GET /{id}/transcript |
| study | `/api/study` | POST /questions/generate, POST /questions/attempt, GET /questions/attempts/{course_id}, GET /questions/{course_id} |
| feedback | `/api/feedback` | POST /submit (multipart), GET /all, GET /{submission_id}, GET /history/{course_id} |
| tutor | `/api/tutor` | POST /chat, GET /sessions, GET /sessions/{id}, POST /sessions, DELETE /sessions/{id} |
| exam | `/api/exams` | POST /config, GET /config/{course_id}, GET /config/{id}/detail, PUT /config/{id}, DELETE /config/{id}, POST /{id}/generate, GET /{id}/papers, GET /paper/{id}, POST /paper/{id}/submit, GET /paper/{id}/submission |
| notes | `/api/notes` | POST /generate, GET /all, GET /course/{course_id}, PATCH /{material_id}, POST /{material_id}/reset |
| dashboard | `/api/dashboard` | GET /stats (score_trend, avg_score, weak_topics, streak, total_submissions) |
| goals | `/api/goals` | GET /, POST /, PATCH /{goal_id}, DELETE /{goal_id} |
| calendar | `/api/calendar` | GET /, POST /, DELETE /{event_id} *(edit endpoint not yet implemented)* |
| queue | `/api/queue` | Internal — RQ job status polling |

### Database Models

`User`, `Course`, `Enrollment`, `CourseUnit`, `CourseMaterial`, `Summary`, `Chunk`, `Transcript`, `TranscriptSegment`, `Topic`, `QuestionSet`, `GeneratedQuestion`, `UserAttempt`, `AssignmentSubmission`, `AssignmentFeedback`, `FeedbackCriteriaScore`, `TutorChatSession`, `TutorChatMessage`, `ExamConfig`, `ExamSection`, `GeneratedExamPaper`, `ExamSubmission`, `StudyGoal`, `CalendarEvent`, `EmailVerificationToken`, `PasswordResetToken`.

Key recent additions:
- `ExamConfig` / `ExamSection` / `GeneratedExamPaper` / `ExamSubmission` — exam study mode (migrations `e1f2a3b4c5d6`, `f2c3d4e5a6b7`)
- `assignment_feedback.highlights` — JSON inline annotations (passage_text, feedback, suggested_rewrite)
- `Summary.user_content` + `Summary.updated_at` — for editable user-saved notes
- `GeneratedQuestion.set_id` / `unit` / `created_at`
- `MaterialType` enum now includes `DOCX`

### Content Processing Pipeline

- `pdf_parser.py` — PDF text extraction
- `slide_parser.py` — PPTX text + speaker notes (with `[Slide N]` markers)
- `docx_parser.py` — DOCX text extraction
- `audio_transcriber.py` — Whisper (`whisper-1`) transcription with timestamped segments
- `topic_extractor.py` — Identify topic breakdowns from transcripts (drives lecture timeline)
- `chunker.py` — Split extracted text into titled topic chunks
- `orchestrator.py` — Coordinates: parse → chunk → transcript/topics → store
- Background processing via Redis + RQ worker (`workers/processing_worker.py`)
- Storage on DigitalOcean Spaces (`storage_service.py`)

### AI Services (OpenAI)

- `ai_config.py` — Model map (`fast` = gpt-4o-mini, `standard` = gpt-4o, `transcription` = whisper-1), client factory, per-task token limits
- `base_ai_service.py` — Shared `call_ai` wrapper: prompt loading, JSON-mode calls, Pydantic-schema validation, retry-on-failure
- `cache.py` — Redis caching (24h TTL keyed by material + params)
- `ai_logger.py` — JSON logging (tokens, latency, model) for every call
- `question_generator.py` — MCQ / short-answer / essay generation
- `notes_generator.py` — Structured note generation with sections + key concepts
- `feedback_generator.py` — Rubric-based assignment marking with strengths/improvements/next_steps **plus 2–4 inline passage highlights**
- `answer_scorer.py` — Grades user answers (long-answer/essay scoring)

Prompts live in `services/ai/prompts/` (`tutor_system.txt`, `feedback_system.txt`, `notes_system.txt`, `question_gen_system.txt`, `summariser_system.txt`, `answer_feedback_system.txt`, and exam prompts `exam_mc_system.txt` / `exam_short_answer_system.txt` / `exam_essay_system.txt`).

### Exam Study Mode (Module 5)

- `exam_service.py` (~660 lines) + `question_generation_service.py` — config CRUD, multi-section paper assembly, multi-paper generation from one config, submission + AI marking
- Models: `ExamConfig` (total marks, duration, difficulty mix, section config), `ExamSection` (type/marks/weight/source topics), `GeneratedExamPaper`, `ExamSubmission`
- Frontend: `exam-practice-page.tsx` at `/exam-practice` (config builder + timed paper UI + submission), `exam-service.ts`, nav link in `AppTopBar`

### AI Tutor

- Per-course persistent chat sessions (`TutorChatSession` / `TutorChatMessage`) with full CRUD
- Material-grounded answers: retrieves and keyword-scores course summaries/chunks/transcripts, injects top matches as context, cites sources
- 4 tutor styles (helpful / direct / gen-z / socratic) with distinct prompt guidance
- File attachments (images via gpt-4o vision; PDF/DOCX/TXT via text extraction)
- AI-generated follow-up suggested prompts, auto-derived session titles

### Infrastructure

- Alembic migrations (current head: `f2c3d4e5a6b7_add_exam_submissions`)
- JWT auth with dual httpOnly cookies (access 2h, refresh 30d) + Google OAuth via authlib
- SMTP email via fastapi-mail + Gmail App Password (verification, password reset)
- Avatar storage on DigitalOcean Spaces (`avatars/{user_id}/`)
- Docker Compose: `api`, `worker`, `db` (Postgres 17), `redis` (Redis 7), `frontend`
- **CI/CD (GitHub Actions):** `ci.yml` — backend ruff lint + format check, pytest with **75% coverage gate**, frontend ESLint + build, Docker build verification. `deploy.yml` — SSH deploy to a DigitalOcean droplet.

### Tests (34 test files)

- Routers: auth, courses, content, tutor, feedback, upload, exam
- Services: PDF parser, chunker, processing pipeline, question schemas, storage, course service, content chunking, exam paper generation/retrieval
- Models: question models
- Integration: notes editing, attempt history, feedback, transcription, exam submission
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
| AI Tutor | `/ai-tutor` | Persistent chat sessions, deletion, file attachments, source citations |
| Mark Assignments | `/mark-assignments` | Submit + rubric feedback + strengths/improvements/next_steps + inline highlights |
| Exam Practice | `/exam-practice` | Config builder, paper generation, timed paper UI, submission |
| Calendar | `/calendar` | Monthly view + create/delete events |
| Profile | `/profile` | Edit profile, avatar, password, delete account |
| Settings | `/settings` | Redirects to /profile |
| Lecture Timeline | embedded | Topic timeline + transcript playback for recordings |

**Components**

`AppTopBar`, `AppSidebar`, `Navbar`, `Footer`, `FileUpload`, `CourseModulesPanel`, `ProcessingStatusBadge`, `ProtectedRoute`, `MathRenderer`, `LectureTimeline`, `HighlightedText` (renders inline feedback annotations).

**Hooks**

`useCourses`, `useProcessingStatus` (polls material status every 4s, stops on terminal state).

**Services**

`auth-service.ts`, `course-service.ts`, `content-service.ts`, `notes-service.ts`, `tutor-service.ts`, `exam-service.ts`.

**Contexts**

- `AuthContext` — global auth state and token management.
- `SidebarDrawerContext` — global mobile-drawer state for `AppSidebar` + lightweight overlay coordinator. Exposes `registerOverlay(id, close)` / `closeOthers(id)` so opening any drawer/dropdown auto-closes the others (mobile UX: one overlay at a time).

**Responsive design system** (rounds 0–9)

- Content-driven Tailwind breakpoints in `tailwind.config.js`: `sm=640`, `md=900`, `lg=1180`, `xl=1400` (shifted up from defaults because the app's content density cramps at the stock 768/1024).
- Identity vocabulary captured in `tasks/identity.md` — brand palette (`#023e8a` lead, `#03045E` deep navy), Inter weight-heavy type ramp, ease-out-expo motion @ 150/200ms, `rounded-lg`/`rounded-xl`/`rounded-2xl` radius ladder.
- AppSidebar collapses to a translate-x drawer below `md`. AppTopBar tabs collapse to a "Menu" dropdown below `lg`. Notes page goes editor-only → editor+list → full 3-column as viewport widens. AI tutor chat history is an inline width-collapse at `lg+` and a no-backdrop translate-x overlay at `<lg`.

---

## Core Spec Modules — Status

| Module | Status |
|---|---|
| 1. Lecture Recording Import (Whisper, timestamped topics, timeline) | ✅ Complete |
| 2. Slide Deck → Practice Questions (MC / short / essay) | ✅ Complete |
| 3. Tutorial Sheet Converter / Notes (LaTeX via KaTeX) | ✅ Complete |
| 4. Assignment Feedback Engine (rubric + inline highlights) | ✅ Complete |
| 5. Exam Study Mode (config → multi-paper generation → timed UI → marking) | ✅ Complete |
| Bonus: AI Tutor (per-course persistent chat, material-grounded) | ✅ Complete |

---

## What's Still Missing

These are polish/infra items beyond the core spec — none block a demo.

### Small feature gaps
- **Calendar edit** — only create/delete; no PATCH endpoint
- **Material delete / re-process** — no endpoints or UI; a failed upload can't be retried or removed
- **Material detail view** — can't view raw extracted text / transcript content outside the lecture timeline

### Infra & QA
- **Staging deploy** — `deploy.yml` (SSH → DigitalOcean droplet) exists but the environment is not confirmed live
- **E2E tests** — only unit/integration (34 test files); no Playwright/Cypress. Frontend CI is lint + build only (no component tests)
- **Mobile hardware QA** — responsive layout landed (rounds 0–9) but not yet validated on real iOS Safari / Android Chrome devices

### Possible improvements (not gaps, but worth noting)
- **Tutor retrieval** uses keyword token-overlap scoring, not embeddings/vector search — fine for small courses, weak on paraphrased questions
- **No streaming** in tutor responses — shows "Thinking…" then the full answer; token streaming would improve perceived latency

---

## Database Migrations

After pulling the latest code:

```bash
docker compose exec api alembic upgrade head
```

Current head is `f2c3d4e5a6b7_add_exam_submissions` (chain: `a7b3c2d1e9f4_reconcile_schema_drift` → `e1f2a3b4c5d6_add_exam_config_tables` → `f2c3d4e5a6b7_add_exam_submissions`). The reconcile migration uses `ADD COLUMN IF NOT EXISTS` and is safe to run against any database whether columns were previously added by hand or not.

Earlier auto-generated migration `0abb96fa5beb` originally contained a destructive `drop_table('calendar_events')`. The destructive op has been removed; the migration now only adds columns to `generated_questions`. Calendar data is safe.

If `alembic current` shows a revision the team doesn't recognise, contact the repo lead before forcing changes — never hand-patch columns into Postgres without a migration.

---

## Architecture Quick Reference

```
UniPulse/
├── backend/
│   ├── app/
│   │   ├── routers/          # auth, courses, content, study, feedback, tutor,
│   │   │                     # exam, notes, dashboard, goals, calendar, queue
│   │   ├── models/           # SQLModel DB models
│   │   ├── schemas/          # Pydantic request/response schemas
│   │   ├── services/
│   │   │   ├── ai/           # OpenAI wrappers, caching, logging, prompts
│   │   │   └── content_pipeline/  # parse → chunk → transcript → topics → store
│   │   ├── workers/          # RQ processing worker
│   │   ├── migrations/       # Alembic versions
│   │   ├── tests/            # pytest
│   │   └── main.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── pages/            # ~21 route-level page components
│   │   ├── components/       # AppTopBar, FileUpload, LectureTimeline, etc.
│   │   ├── hooks/            # useCourses, useProcessingStatus
│   │   ├── services/         # API client functions
│   │   └── contexts/         # AuthContext, SidebarDrawerContext
│   └── vite.config.ts
├── .github/workflows/        # ci.yml, deploy.yml
└── docker-compose.yml
```

## Team Ownership

| Area | Owner |
|---|---|
| Auth + backend architecture | Saai |
| Content pipeline (Whisper, parsing, chunking) | Lwin |
| AI question generation + feedback + exam | Tvisha |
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
