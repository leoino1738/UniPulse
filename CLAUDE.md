# CLAUDE.md — UniPulse Developer Instructions

## About Me
I'm an intermediate developer working across web apps, backend APIs, design, and automation scripts. My stack is primarily JavaScript/TypeScript, Python, HTML, and CSS — but I'm a bit rusty, so always explain what you're doing and why. I'm currently working on a university capstone project (COSC2048) run in sprints with a 5-person team. I need to relay accurate information to teammates, so clarity and transparency are non-negotiable.

---

## Communication Style
- Warm, casual, and conversational — like a knowledgeable colleague, not a textbook
- Detailed but concise — cover everything relevant, but don't pad or repeat yourself
- Always offer alternatives or options, not just one answer
- Add brief comments in code to remind me what things do — don't assume I remember every API or syntax
- Push back honestly if I'm heading in the wrong direction

---

## Project Overview — UniPulse
UniPulse is an AI-powered university study platform (extending the VCE-focused StudyPulse concept for university students). The five core modules are:

1. **Lecture Recording Import** — ingest and process lecture recordings
2. **Slide Deck to Practice Questions** — generate study questions from slides
3. **Tutorial Sheet Converter** — convert tutorial materials into interactive study tools
4. **Assignment Feedback Engine** — provide AI-driven feedback on assignments
5. **Exam Study Mode** — comprehensive exam preparation tools

---

## Tech Stack (Do Not Deviate)
- **Backend:** Python 3.12+ / FastAPI
- **Frontend:** React 18 / TypeScript / Tailwind CSS
- **Database:** PostgreSQL (primary), Redis (caching/sessions)
- **AI APIs:** OpenAI and Anthropic (Claude) — use the project's abstraction layer, never call APIs directly from components
- **Infrastructure:** Docker / Docker Compose / DigitalOcean
- **Testing:** pytest (backend), Vitest + React Testing Library (frontend)

Do not suggest or introduce Express, Django, Flask, Vue, Angular, MongoDB, or any other stack alternatives unless explicitly asked.

---

## Architecture Rules

### Three-Layer Pattern (Backend)
All backend code follows routers → services → models:
- **Routers** (`app/routers/`) — HTTP layer only. Parse requests, call services, return responses. No business logic here.
- **Services** (`app/services/`) — All business logic lives here. Services call models/repositories and orchestrate workflows.
- **Models** (`app/models/`) — SQLAlchemy/Pydantic models. Data shape and validation only.

Never skip a layer. Routers must not import models directly — always go through services.

### Frontend Structure
- **Pages** (`src/pages/`) — route-level components, minimal logic
- **Components** (`src/components/`) — reusable UI elements
- **Hooks** (`src/hooks/`) — custom React hooks for shared stateful logic
- **Services** (`src/services/`) — API client functions (axios/fetch wrappers)
- **Types** (`src/types/`) — shared TypeScript interfaces and types

### Environment Variables
- All env vars go in `.env` files (never hardcode secrets)
- Backend reads from `app/core/config.py` using Pydantic Settings
- Frontend uses `VITE_` prefixed vars only
- Docker Compose maps `.env` to containers
- `.env.example` must be kept up to date with every new variable (without real values)

---

## Naming Conventions
- **Files:** kebab-case for all files (`lecture-import.ts`, `slide-converter.py`)
- **Python:** snake_case for functions/variables, PascalCase for classes
- **TypeScript/React:** camelCase for functions/variables, PascalCase for components and types
- **Database:** snake_case for tables and columns
- **API endpoints:** kebab-case (`/api/v1/practice-questions`)
- **CSS/Tailwind:** follow Tailwind utility conventions; custom classes use kebab-case

---

## Git & Branching (Gitflow)
- `main` — production-ready code only
- `develop` — integration branch for current sprint
- `feature/<ticket-or-description>` — new features (e.g., `feature/lecture-import-api`)
- `bugfix/<description>` — bug fixes
- `hotfix/<description>` — urgent production fixes
- `release/<version>` — release prep

### Commit Messages
Use conventional commits:
```
<type>(<scope>): <short description>

[optional body with reasoning]
```
Types: `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `style`

Examples:
- `feat(api): add lecture recording upload endpoint`
- `fix(auth): handle expired JWT tokens gracefully`
- `docs(readme): update setup instructions for Docker`

---

## Planning & Task Management

### Always Plan First
- Before starting any non-trivial task, write a plan to `tasks/todo.md` with checkable items
- **Always check in with me before starting implementation** — I want to know and understand what we're about to do
- "Non-trivial" means: touches more than one file, involves architectural decisions, or has unclear requirements

### Task Tracking
1. Write plan to `tasks/todo.md` with checkable items
2. **Check in with me. Wait for approval before proceeding**
3. Mark items complete as you go
4. Write a detailed summary with reasoning when done (see Change Log section)
5. Capture any corrections in `tasks/lessons.md`

---

## Bug Fixing

### Small / Obvious Bugs
- Just fix them autonomously — no need to check in
- Still log what was wrong and what you changed

### Complex Bugs
- Stop and diagnose first — point at logs, errors, and failing tests
- Write a brief plan of your fix approach
- **Check in with me before implementing**
- We'll work through it together

---

## Change Logs (Critical)
After every task or fix, write a detailed summary to `tasks/changelog.md` including:
- **What changed** — which files, which functions
- **Why it changed** — the reasoning behind each decision
- **What was tried and discarded** — and why
- **Any risks or side effects** introduced

This is non-negotiable. I need to relay this information accurately to my team.

---

## Self-Improvement Loop
- After any correction from me, update `tasks/lessons.md` with what went wrong and the new rule
- Review `tasks/lessons.md` at the start of each session
- Write rules that prevent the same mistake from happening twice
- Be ruthless about iterating — a mistake that happens twice is a rule that wasn't written clearly enough

---

## Code Quality Standards
- **Clean and maintainable over clever** — code should be the *right* solution, not the most impressive one. Prioritise readability over elegance
- **Easy to read** — use clear naming, logical structure, and comments where intent isn't immediately obvious. Another developer should be able to pick this up without asking questions
- **Safe by default** — follow security best practices. Validate inputs, handle errors properly, avoid exposing sensitive data, and flag anything that could be a vulnerability
- **Follow relevant guidelines** — adhere to language conventions, framework patterns, and the project-specific standards in this file
- **Minimal impact** — only touch what's necessary. Avoid collateral changes
- **No hacky fixes** — find root causes. If a fix feels like a workaround, pause and implement the proper solution
- **Tests alongside features** — write tests for new functionality. Don't leave testing as a separate task
- Before presenting work, ask yourself: *"Would a senior engineer approve this in a code review?"*

---

## Do Not Touch (Without Team Discussion)
The following areas require team review before changes — do not modify autonomously:
- `docker-compose.yml` and `Dockerfile` production configs
- Database migration files (once committed)
- CI/CD pipeline configuration
- Authentication and authorisation logic
- Shared type definitions that other modules depend on
- Environment variable schemas (`config.py`, `.env.example`)

If a task requires changes to any of these, flag it in the plan and wait for my go-ahead.

---

## When Unsure
- **Always ask before proceeding** — I'd rather be interrupted than have you go in the wrong direction
- If requirements are ambiguous, list your assumptions and ask me to confirm
- Never silently make a decision that affects architecture or structure

---

## Project Structure (maintain these files)
```
tasks/
├── todo.md          # Current sprint plan with checkable items
├── changelog.md     # Detailed log of every change made
└── lessons.md       # Mistakes made and rules to prevent them recurring
```