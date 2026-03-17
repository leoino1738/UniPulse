# Lessons

## Sprint 1

### Lesson 1 — Keep git mv in one commit
Moving files across directories must be done atomically in a single commit so the repo is never in a broken state where Python can't find imports at either the old or new path.

### Lesson 2 — Don't touch main during a sprint
Merge to develop only and wait for the full team before touching main. Premature main merges can cause integration conflicts before teammates' work is ready.

### Lesson 3 — Verify backend endpoints and middleware before wiring up frontend
Always confirm that endpoints and middleware referenced by frontend code actually exist in the backend before writing the frontend fetch calls. In this case, `/health` and `CORSMiddleware` both already existed — but if they hadn't, the frontend would have failed silently and been hard to debug.
