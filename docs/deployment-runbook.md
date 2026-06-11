# UniPulse — Deployment Runbook

How UniPulse is deployed, what it needs, how to verify a release, and how to roll
back. Audience: whoever is on release duty (currently Saai owns infra).

---

## 1. At a glance

- **Trigger:** every push to **`main`** runs `.github/workflows/deploy.yml`.
- **Mechanism:** the workflow SSHes into the DigitalOcean droplet, pulls `main`,
  and runs `docker compose up -d --build`.
- **Schema:** the app **initialises its own schema on startup** (no manual
  migration step — see §5).
- **Services:** `docker-compose.yml` brings up `db` (Postgres 17), `redis`,
  `api` (FastAPI), `worker` (RQ), and `frontend` (nginx serving the built SPA,
  proxying `/api` → `api:8000`).

```
push to main ──> GitHub Actions (deploy.yml) ──ssh──> droplet
                                                         │
                                          git pull main; docker compose up -d --build
                                                         │
                                   api starts → run_migrations() + create_all → ready
```

---

## 2. One-time droplet prerequisites

The droplet is expected to already have:

1. **Docker + Docker Compose v2** installed.
2. The repo cloned at **`/root/UniPulse`** (the path is hard-coded in
   `deploy.yml`). If it lives elsewhere, update the `cd` in the workflow.
3. A populated **`.env`** in the repo root (see §4). This file is **not** in git
   — it must be created on the droplet by hand and kept in sync as new vars are
   added. Use `.env.example` as the template.
4. The droplet's SSH public key authorised for the deploy user.

---

## 3. Required GitHub secrets

`deploy.yml` reads these from the repo's **Settings → Secrets and variables →
Actions**:

| Secret | Purpose |
|---|---|
| `DROPLET_SSH_KEY` | Private SSH key (ed25519) authorised on the droplet |
| `DROPLET_HOST` | Droplet IP / hostname |
| `DROPLET_USER` | SSH user (the workflow uses `…@$DROPLET_HOST`; repo path assumes `root`) |

---

## 4. Required environment variables (`.env` on the droplet)

Mirror `.env.example`. Production values that **must not** keep their defaults:

| Var | Notes |
|---|---|
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | Used by the `db` container; compose builds `DATABASE_URL` from them |
| `JWT_SECRET_KEY` | **Change from the default** — sessions are signed with it |
| `OPENAI_API_KEY` | Required for all AI features (summaries, questions, exams, feedback, tutor) |
| `SPACES_KEY` / `SPACES_SECRET` / `SPACES_BUCKET` / `SPACES_REGION` / `SPACES_ENDPOINT` | DigitalOcean Spaces (object storage). **Currently down — credits expired (`NoSuchBucket`); uploads fail until topped up.** S3-compatible, so any S3 endpoint works. |
| `CORS_ORIGINS` | JSON list incl. the production frontend origin, e.g. `["https://unipulse.app"]` |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASSWORD` / `SMTP_FROM` | Email verification + password reset (Gmail App Password works) |
| `FRONTEND_URL` | Used in OAuth + email links |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_REDIRECT_URI` | Optional — Google OAuth login |
| `APP_ENV` / `DEBUG` | Set `APP_ENV=production`, `DEBUG=false` for prod |

> Note: `docker-compose.yml` overrides `DATABASE_URL`/`REDIS_URL` with the Docker
> service hostnames (`db`, `redis`), so the localhost values in `.env` are only
> used for non-Docker local dev.

---

## 5. Database schema — how it is created (no manual migration step)

On startup the API initialises the schema itself (`backend/app/main.py`):

1. **`run_migrations()`** (`db_migrations.py`) runs at import — a list of
   idempotent `ALTER TABLE … ADD COLUMN IF NOT EXISTS` statements. Errors are
   swallowed, so on a brand-new DB (tables not yet created) it simply no-ops.
2. **`create_db_and_tables()`** runs in the FastAPI lifespan — `SQLModel.metadata.create_all`,
   which creates any missing tables (with all current columns) from the models.

Net effect: **a fresh database and an existing one both converge to the correct
schema with no manual command.** `docker compose up` is all that's needed.

> ⚠️ **Do not run `alembic upgrade head` to provision a fresh database.** Alembic
> migration files exist under `backend/app/migrations/`, but the chain currently
> fails on an empty DB (two revisions both `ADD COLUMN generated_questions.set_id`
> → `DuplicateColumn`). The deploy path does **not** use Alembic; the startup
> path above is the source of truth. If the team later wants Alembic to be
> authoritative again, the duplicate `set_id` add must be made conditional first.

---

## 6. Manual deploy / redeploy

The automatic deploy on push to `main` is preferred. To deploy by hand:

```bash
ssh <user>@<droplet>
cd /root/UniPulse
git fetch origin && git checkout main && git pull origin main
docker compose up -d --build
docker compose ps           # all services Up
```

After a dependency change, rebuild explicitly: `docker compose build && docker compose up -d`.

---

## 7. Verifying a release

```bash
# On the droplet (or against the public URL):
curl -fsS http://localhost:8000/health           # {"status":"ok","version":"0.1.0"}
docker compose logs --tail=50 api                 # "Application startup complete"
docker compose logs --tail=50 worker              # RQ worker listening
```

Smoke test through the UI: register → log in → upload a PDF/DOCX and watch it
reach **Ready** (exercises storage + worker) → generate practice questions.

---

## 8. Rollback

The fastest rollback is to redeploy a known-good commit on the droplet:

```bash
ssh <user>@<droplet>
cd /root/UniPulse
git checkout <previous-good-sha>
docker compose up -d --build
```

Alternatively, revert the offending merge on `main` (`git revert -m 1 <merge-sha>`,
push) and let `deploy.yml` redeploy. Schema is additive (create-all +
`IF NOT EXISTS`), so rolling the code back does not require a DB rollback.

---

## 9. Troubleshooting

| Symptom | Likely cause / fix |
|---|---|
| `502 Bad Gateway` from the frontend | `api` not up yet, or nginx cached a stale `api` IP after an `api`-only rebuild → `docker compose restart frontend` |
| Uploads fail with `NoSuchBucket` | DigitalOcean Spaces credits expired — top up, or point `SPACES_*` at another S3 bucket |
| AI features return errors | `OPENAI_API_KEY` missing/invalid in `.env` |
| `api` restart loop | Check `docker compose logs api` — usually a bad `.env` value or DB unreachable |
| No verification / reset emails | `SMTP_*` not configured |

---

## 10. Staging checklist

- [ ] Droplet has Docker + Compose and the repo at `/root/UniPulse`
- [ ] `.env` populated with production values (`JWT_SECRET_KEY` changed, `APP_ENV=production`)
- [ ] GitHub secrets set (`DROPLET_SSH_KEY`, `DROPLET_HOST`, `DROPLET_USER`)
- [ ] Push to `main` → `deploy.yml` green
- [ ] `/health` returns ok; `api` + `worker` logs clean
- [ ] **Confirm the staging droplet is actually serving the app once DigitalOcean
      credits are restored** (storage-dependent flows can't be fully validated
      until then)
