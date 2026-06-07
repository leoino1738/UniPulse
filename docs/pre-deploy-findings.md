# UniPulse — Pre-Deployment Findings

**Date:** 2026-06-07
**Scope:** Final codebase sweep against the capstone spec. All 5 core modules + AI Tutor are built and wired end-to-end; the items below are the remaining gaps before deployment. Each is cited with exact file:line so the owner can verify independently.

> Caveats: #4 and #5 are runtime/credentials state, not code — they need someone with droplet/DigitalOcean access to confirm. Everything else is verifiable right now by opening the cited lines.

---

## 1. DOCX / image upload blocked in the UI (real bug)

Backend accepts DOCX + images (with vision OCR); the main uploader silently blocks them. All client-side, in `frontend/src/components/FileUpload.tsx`:

- [ ] Line **18–24** — `ALLOWED_TYPES` array (no DOCX, no image MIME types)
- [ ] Line **26** — `ALLOWED_EXTENSIONS = ['PDF','PPTX','MP3','WAV','MP4']`
- [ ] Line **49–50** — `validateFile()` rejects anything not in that array
- [ ] Line **154** — `accept=".pdf,.pptx,.mp3,.wav,.mp4"` (file picker won't even show DOCX/images)
- [ ] Line **168** — help text "PDF, PPTX, MP3, WAV, MP4"

Backend, already correct (for contrast): `backend/app/routers/content.py:24–35` — `ALLOWED_TYPES` includes DOCX + PNG/JPG/WEBP.

**Owner:** Alit (file upload UI)

---

## 2. Test coverage gate is 63%, spec requires 80%+ on new code

- [ ] `.github/workflows/ci.yml:62` — `--cov-fail-under=63`

**Owner:** Saai (backend architecture / CI)

---

## 3. Zero frontend tests, no E2E (spec mandates Playwright)

- [ ] `.github/workflows/ci.yml:65–102` — frontend job runs install + lint + `npm run build` only, no test step
- [ ] `frontend/package.json` — no `playwright`, `vitest`, `cypress`, or `@testing-library` deps
- [ ] `frontend/` — only `tailwind`, `eslint`, `vite`, `postcss` configs; no `playwright.config` / `vitest.config`

**Owner:** Leo (frontend) + QA

---

## 4. Staging deploy not confirmed live

- [ ] `.github/workflows/deploy.yml` — triggers on push to `main`, SSH → DigitalOcean droplet. Workflow exists; the live environment has not been confirmed serving. Needs someone to hit the live URL.

**Owner:** Saai (infra)

---

## 5. DigitalOcean Spaces storage down (credits expired → `NoSuchBucket`)

Config/credits, not buggy code. Blocks **every** upload regardless of file type.

- [ ] `backend/app/services/storage_service.py:11–16` — boto3 client reads `SPACES_REGION/ENDPOINT/KEY/SECRET/BUCKET`
- [ ] `storage_service.py:27` (`put_object`) and `:40` (`get_object`) — where the bucket call fails when credits are gone
- [ ] `backend/app/services/auth_service.py:171,177` — avatar upload uses the same bucket (also affected)

Workaround for local testing without credits: point storage at a local filesystem folder or a local MinIO container (S3-compatible — usually just a base-URL/key swap).

**Owner:** Lwin (content pipeline / storage)

---

## 6. Documentation incomplete

- [ ] `docs/` contains only `adr-001-spec-deviations.md` + `backend-architecture.md`
- [ ] Missing per spec: **deployment runbook**
- [ ] Missing per spec: **testing report**

**Owner:** whole team / doc lead

---

## 7. Minor feature seams (won't block a demo)

- [ ] `backend/app/routers/calendar.py:15,23,32` — only GET, POST, DELETE; no PATCH/edit endpoint
- [ ] `backend/app/routers/content.py:38–116` — upload/status/summary/topics/transcript only; no delete or re-process endpoint (a failed upload can't be retried/removed)

**Owner:** Leo (calendar UI) + Lwin (content)

---

## Priority order suggested

1. **#5** — unblock storage (or add local fallback); nothing upload-related can be tested until this is resolved.
2. **#1** — quick frontend fix; unlocks a finished feature (Module 3 OCR) that's currently unreachable.
3. **#2 / #3** — raise coverage toward 80% + add a few Playwright happy-path flows (Testing = 15% of grade).
4. **#4** — confirm staging is live (Working Product = 25%).
5. **#6** — deployment runbook + testing report (Documentation = 10%).
6. **#7** — nice-to-have polish.
