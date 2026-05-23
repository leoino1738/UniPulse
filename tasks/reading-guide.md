# Reading Guide — While You Wait for Reset

Three things to read, in order. Each has a question for you to answer before Round 1 kicks off — that way we start with all design decisions locked, not paused mid-round.

---

## 1. `tasks/identity.md` (5 min)

This is the source of truth for every visual choice from here on. Skim the whole thing, but focus on the **"Mobile rule"** lines under each section — those are the prescriptions that bind the rest of the work.

**Decide:**
- The brand palette I extracted is led by `#023e8a` / `#03045E` (custom hex), not Tailwind's `blue-*`. **Is that the real brand blue, or is something else "official"?** If there's a brand guide somewhere I missed, point me to it before Round 1.
- The `max-w-prose` (~65ch) cap on the note editor is a *proposal*, not extracted from existing code. **OK to introduce, or do you want the note editor to keep full-width prose on mobile?**

---

## 2. `~/.claude/plans/responsive-design-desktop-peppy-lecun.md` (10 min)

The full approved plan. Most of it is locked, but two areas are worth re-reading now that you've seen the identity:

**"Implementation order" (Steps 0–11)** — Step 0 is done. Steps 1–11 run after reset. Glance at Step 6 (Notes drawers) and Step 4 (table→card) since those are the highest-risk structural changes.

**"Execution model" (4 rounds)** — Reminder of the dev-agent/QA-agent loop. Round 1 will be the biggest single round (foundation padding everywhere + new sidebar drawer + state lifting). If you'd rather split Round 1 into 1a (padding only, near-zero risk) and 1b (sidebar drawer, structural), say so.

**Decide:**
- Round 1 single-pass or split 1a/1b? (Default: single-pass, but split is safer if you want to ship the padding fixes independently.)
- Hamburger location in `AppTopBar`: left-of-logo or right-edge? (Standard convention is left; right is rarer but matches some mobile-first apps.)

---

## 3. `tasks/changelog.md` (top entry, 2 min)

The Step 0 entry is at the top. **Confirm the "Caveats" section reflects what you expect** — particularly that I had to do code-derived identity extraction instead of the live-pixel impeccable flow because Chrome MCP was disconnected this session. If you'd rather we redo identity extraction with the live flow when MCP is back, flag it now and Step 11's polish pass can re-run extract first.

---

## What Round 1 will do (so you know what to expect)

When you resume after reset, Round 1 spawns:

1. **Dev agent** — implements two things:
   - Find/replace `p-8` → `p-4 md:p-8` across all protected page shells (mechanical, ~10 files).
   - Build the AppSidebar drawer: add `hidden md:flex` to existing sidebar, add a hamburger button in AppTopBar, wire a `useState` open/close, render a slide-out drawer with `bg-gray-900/40` backdrop on `<md`. Reuse Navbar's hamburger pattern as a reference (don't reinvent).
2. **QA agent** — audits diff against acceptance criteria: no horizontal scroll at 375/390/414, drawer opens and closes, lint passes, no `#000`/`#fff` introduced, motion uses the existing ease-out-expo curve.
3. **I run** `npm run lint` and report results before promoting to Round 2.

Estimated agent token cost for Round 1: ~3 spawns (dev → QA → likely one fix-and-recheck). The padding change is trivial; the drawer is where real review happens.

---

## If you want to do anything yourself in the meantime

Two quick wins that don't burn agent tokens and would unblock things:

- **Add a `PRODUCT.md` at the repo root.** Impeccable expects one — even a half-page on "Users / Product Purpose / Brand voice / Anti-references" makes its later `polish` and `critique` passes dramatically better. I can scaffold one for you to fill in if you want.
- **Pull a real device** (your phone, an iPad) and open `http://localhost:3001/` on it via your local network. Note any pages that already break — those become extra targets for Round 1.

Otherwise just rest your meter. See you after reset.
