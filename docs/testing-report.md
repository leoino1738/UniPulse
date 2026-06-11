# UniPulse — Testing Report

A snapshot of the automated test suite: what runs, real coverage numbers, and
where the gaps are. Generated from the unified suite on **2026-06-11**.

---

## 1. Summary

| Layer | Tooling | Count | Result |
|---|---|---|---|
| Backend unit + integration | pytest | **267 tests** | ✅ pass |
| Backend coverage | pytest-cov | **81.2%** (3 255 / 4 007 stmts) | ✅ gate `--cov-fail-under=80` |
| Frontend components | Vitest + Testing Library | **10 tests** (3 files) | ✅ pass |
| End-to-end | Playwright | **5 flows** | ✅ pass |

All four run in CI (`.github/workflows/ci.yml`): `backend`, `frontend`
(lint → vitest → build), `docker`, and `e2e`.

---

## 2. Backend tests (pytest, 267 tests, 81.2%)

### Suite shape
- One unified tree at `backend/tests/` (routers / services / models / workers +
  integration). It was previously split across two directories, half of which
  never ran in CI; the trees were merged so every test now executes.
- `backend/pytest.ini`: `pythonpath = app`, `--import-mode=importlib` (lets
  duplicate test basenames coexist without `__init__.py`).
- `conftest.py`: an in-memory SQLite engine per test, a `client` fixture with
  the DB dependency overridden, an autouse Redis-flush fixture (so the AI
  response cache never leaks between tests), and a dummy `OPENAI_API_KEY` so the
  OpenAI client *constructs* hermetically (calls are mocked).

### Coverage by area
- **Models — ~100%.** All SQLModel tables fully exercised.
- **Routers — high.** courses / calendar / dashboard / flashcards / goals 100%;
  feedback 95%, tutor 96%, notes 93%, content 91%, exam 80%. Lower: `study` 67%,
  `auth` 61%, `queue` 47% (RQ status polling).
- **Schemas — high.** Most 100%; feedback/notes schemas ~84%.
- **Services — mixed.** calendar/notes generators ~100%, feedback_generator 95%,
  cache 84%, base_ai_service 80%, ai_stub 93%. Lower: `question_generator` 69%,
  `answer_scorer` 78%, and the big one, **`auth_service` 37%**.

### Where the gaps are (and why)
- **`auth_service` (37%, 156 lines uncovered)** — the bulk of the uncovered code
  is Google OAuth, SMTP email (verification / password reset), and avatar upload
  to Spaces. These are external-integration paths that are awkward to unit-test
  and partly blocked by the down storage/credentials; covered indirectly by the
  auth router tests and the E2E register/login flow.
- **`queue` router / RQ internals (47%)** — job-status plumbing.
- **Exam / question generation services** — happy paths covered; some branch and
  error paths remain.

### Run it
```bash
# In the backend dir, with a Postgres-less SQLite run + a Redis on :6379:
cd backend && python -m pytest --cov=app --cov-report=term-missing --cov-fail-under=80
```
`.coveragerc` omits the E2E-only `e2e_bootstrap.py`.

---

## 3. Frontend component tests (Vitest, 10 tests)

Vitest + `@testing-library/react` + jsdom. Config in `vitest.config.ts`; test
files (`*.test.tsx`) live next to their components and are excluded from the
production `tsc` build.

| File | What it covers |
|---|---|
| `components/FileUpload.test.tsx` | Accepts DOCX + PNG (the OCR path), rejects unsupported types and files > 500 MB, surfaces upload errors (axios mocked) |
| `pages/mark-assignments-page.test.tsx` | Empty state, and on select renders the rubric breakdown, strengths / improvements / next-steps, and inline annotations |
| `pages/exam-practice-page.test.tsx` | Config builder (generate disabled until a material is picked) and the full select → generate happy path |

```bash
cd frontend && npm test          # vitest run
```

---

## 4. End-to-end tests (Playwright, 5 flows)

Five happy paths drive the real UI against the **full stack**, so storage, the
async worker, and persistence are all exercised — not mocked.

| Flow | Exercises |
|---|---|
| `auth.spec.ts` | Register → dashboard; protected-route bounce; log back in |
| `upload.spec.ts` | Upload a DOCX → **MinIO** → worker → parse → summary → "Ready" |
| `practice-questions.spec.ts` | Generate questions from a processed material → attempt → scored |
| `exam-practice.spec.ts` | Configure → generate paper → sit → submit → marked results |
| `mark-assignments.spec.ts` | Submit a draft → rubric feedback renders |

### How it runs without paid services
- **Object storage:** a **MinIO** container (S3-compatible) backs `SPACES_*` via
  an env swap only — no `storage_service.py` change. Uploads run the real path
  despite the expired DigitalOcean credits.
- **AI:** `AI_STUB_MODE=true` makes `call_ai()` return a schema-valid stub
  (`services/ai/ai_stub.py`) instead of calling OpenAI, so the generate / mark /
  feedback flows complete deterministically and for free.
- The stack is `docker-compose.e2e.yml` (db / redis / minio / api / worker /
  frontend) on a dedicated project + alternate ports; the ephemeral DB is
  created from the models on boot.

```bash
docker compose -p unipulse-e2e -f docker-compose.e2e.yml up -d --build
# wait for http://localhost:8100/openapi.json and http://localhost:3100
cd frontend && npx playwright install chromium && npm run e2e
docker compose -p unipulse-e2e -f docker-compose.e2e.yml down -v
```

---

## 5. CI integration

`.github/workflows/ci.yml` runs on PRs to `main`/`develop`:

- **backend** — ruff lint + format, then pytest with the **80% coverage gate**.
- **frontend** — ESLint, Vitest, then `npm run build`.
- **docker** — verifies the backend image builds.
- **e2e** — brings up `docker-compose.e2e.yml`, waits for readiness, runs the
  Playwright suite, and on failure uploads the HTML report + stack logs.

---

## 6. Known gaps / future work

- Raise `auth_service` coverage once OAuth/SMTP/storage can be stubbed or the
  storage credentials are restored.
- E2E currently runs the **chromium** project only; add Firefox/WebKit if
  cross-browser confidence is needed.
- The exam flow E2E submits without answering (the "submit anyway" path) — an
  answered-then-marked variant would add depth.
- Image-OCR and audio-transcription paths construct `OpenAI()` directly and are
  not covered by `AI_STUB_MODE`; the upload E2E uses a DOCX to avoid them.
