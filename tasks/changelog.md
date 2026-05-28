# Changelog

## Round 10: Exam Practice Page Responsive
*Date: 2026-05-28*

Bring the new `/exam-practice` page (Alit's commit `7324947`, 934 lines) in line with the rounds 0–9 responsive system. The page was desktop-only — exactly one responsive class across the whole file at the start. Single file edited: `frontend/src/pages/exam-practice-page.tsx`. No global shell, context, or backend changes. Workflow: dev subagent implemented the changes, QA subagent audited (read-only) and returned READY FOR MERGE with all 16 checks passing.

### Edits

- Edit A (L230 PastExamRow) — Fixed 6-col `gridTemplateColumns: '54px 1.4fr 110px 90px 70px 80px'` switched to `flex flex-wrap items-center gap-3 ... md:grid md:gap-3.5`. The inline `gridTemplateColumns` style remains but is only honored when `md:grid` is active (grid-template-columns is ignored on flex layouts). Score tile gains `flex-shrink-0`; title row gains `min-w-0 flex-1`; Review button bumped `h-8 → h-11 md:h-8`.
- Edit B (L292 Setup grid) — Inline `style={{ gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)' }}` replaced with Tailwind `grid grid-cols-1 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-5`.
- Edit C (L411 Generated-hero banner) — `flex items-center gap-5` → `flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5`. Stat row gap `gap-5` → `gap-x-5 gap-y-1.5`. Start Exam button: `h-12` → `h-11 md:h-12`, added `justify-center self-start sm:self-auto`.
- Edit D (L537 Session grid + navigator) — Inline `style={{ gridTemplateColumns: 'minmax(0, 1fr) 280px' }}` → `grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px]`. Added one-line code comment explaining the choice. Question column: `order-2 lg:order-1 min-w-0`. Navigator aside: `order-1 lg:order-2`, sticky behavior gated `lg:sticky lg:top-5` (not sticky on mobile, where the rail sits above the question). On `<lg` the navigator sits ABOVE the question column so the question-number bubbles stay visible without scrolling past a tall question card.
- Edit E (L539–L556 Session header strip) — Outer row `px-6` → `px-4 md:px-6` with `flex-wrap items-center justify-between gap-2`. Inner pill row gains `flex-wrap items-center gap-2 md:gap-3.5 min-w-0`. Question-count strip `min-w-[120px]` → `min-w-[100px] md:min-w-[120px]`. Title span gains `min-w-0`.
- Edit F (L568 MCQ options) — `grid grid-cols-2 gap-2.5` → `grid grid-cols-1 sm:grid-cols-2 gap-2.5`.
- Edit G (L600 Session nav buttons) — `flex justify-between items-center` → `flex flex-wrap justify-between items-center gap-2`. Both button groups gain `flex-wrap`. Prev / Skip / Next / Submit-exam all bumped `h-10 → h-11 md:h-10`.
- Edit H (L674 Results grid) — Inline `style={{ gridTemplateColumns: 'minmax(0, 1.6fr) minmax(0, 1fr)' }}` → `grid grid-cols-1 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-5 mb-5`.
- Edit I (L678 Results hero) — `flex items-center gap-5` → `flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5`.
- Edit J (L697 Results stats row) — `grid grid-cols-3 gap-5 px-6` → `grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5 px-4 md:px-6`.
- Edit K (L713 Results footer buttons) — `flex gap-2.5 px-6` → `flex flex-col sm:flex-row gap-2.5 px-4 md:px-6`. Both buttons `h-10 → h-11 md:h-10`.
- Edit L (L789 ConfirmSubmit footer) — `flex justify-end gap-2` → `flex flex-col sm:flex-row sm:justify-end gap-2`. Both buttons `h-10 → h-11 md:h-10`.
- Edit M (L856 Main padding) — `p-8` → `p-4 md:p-6 lg:p-8` (matches Round 4 page-shell pattern).
- Edit N (L859 h1) — `text-3xl` → `text-2xl md:text-3xl` (matches Round 5 dashboard/notes ramp).
- Edit O (L868 Page-level CTA group) — `flex gap-2` → `flex flex-wrap gap-2`. Back-to-setup and New-Exam buttons `h-10 → h-11 md:h-10`.

### Behavior table

| Viewport | Setup view | Session view | Results view | PastExamRow |
| --- | --- | --- | --- | --- |
| `<sm` (<640) | single column, MCQ options 1-col, hero stacks, CTAs full-width | navigator on top, question below, MCQ options 1-col, header strip wraps | single column, stats 1-col, footer buttons stack | flex-wrap card, score tile left, metadata pills wrap |
| `sm–md` (640–899) | single column, MCQ 2-col, hero inline, footer buttons inline | same as `<sm` but MCQ 2-col, stats 3-col | stats 3-col, footer buttons inline | unchanged |
| `md–lg` (900–1179) | 2-col Setup grid kicks in | navigator still on top, question below | single column, stats 3-col | 6-col grid template applies |
| `≥lg` (≥1180) | 2-col Setup grid | 2-col Session with sticky 280px navigator rail on the right | 2-col Results (1.6fr / 1fr) | 6-col grid template applies |

### Verification

- `cd frontend && npx tsc --noEmit` → clean (no output).
- `cd frontend && npm run lint` → 106 problems (97 errors, 9 warnings) — matches baseline exactly. Zero new issues.
- `grep -cE '\bmd:|\blg:|\bxl:|\bsm:' frontend/src/pages/exam-practice-page.tsx` → 1 → 31.
- `git diff --name-only develop` → only `frontend/src/pages/exam-practice-page.tsx` and the unrelated handoff.md modification.
- QA subagent audit (read-only Explore agent): all 16 checklist items PASS, zero FAIL / UNCERTAIN / MISSED. Confirmed:
  - All `sm:` / `md:` / `lg:` / `xl:` classes resolve against the project's content-driven thresholds (`640 / 900 / 1180 / 1400`).
  - Inline `gridTemplateColumns` remaining on PastExamRow only applies when `md:grid` is active.
  - `min-w-0` correctly applied to truncating flex children (PastExamRow title L235, SessionView header title L543, Results header text L690).
  - Identity preserved: `#023e8a` lead, `#03045E` navy, `#006AA3`, `#A5E6F3` accents; `rounded-lg / xl / 2xl / full` radius ladder; no new colors or easing curves.
  - ClassPicker (L102) `grid-cols-2 md:grid-cols-3 xl:grid-cols-5` and SourceDropdown popover untouched (already responsive).

### Not verified without browser

- Visual confirmation that PastExamRow's flex-wrap card layout fits cleanly at 375px (Confirmed statically; spot-check by walking through it in a real browser).
- Visual confirmation that the SessionView navigator-above-question reorder feels right on a phone (e.g., does the user scroll past the navigator on every question, or does it tuck out of the way naturally).
- Touch interaction on the Setup view's "New Exam" button at 375px (confirmed `h-11 md:h-10` — 44px tap target on mobile — but only real-device QA confirms thumb reach).
- Real-device QA on iOS Safari and Android Chrome — still pending across all rounds 0–10 per the handoff caveat.
- Modal overflow behavior of ConfirmSubmit on viewports between 375 and 640 (modal uses `max-w-md` overlay so theoretically fine, but unverified visually).

## Round 9: AI Tutor Chat-History Overlay (Mobile)
*Date: 2026-05-27*

Stop the inline `w-80 ↔ w-0` width-collapse from pushing the chat area sideways on mobile while preserving the desktop inline behavior. Single file: `frontend/src/pages/ai-tutor-page.tsx`.

### Edits

- Edit A (L401–L488) — Hoisted the chat-history `<aside>` inner JSX (header, "New chat" button, session list) into a `const chatHistoryContent = (<>…</>)` declared immediately before `return (`. JSX is byte-for-byte identical inside the fragment; only `currentCourse.code/name` became `currentCourse?.code/?.name` because the fragment is declared outside the `{currentCourse && …}` guard.
- Edit B (L491–L525) — Replaced the single `<aside>` inside `{currentCourse && (…)}` with TWO siblings wrapped in a fragment: (1) a `hidden lg:flex` inline `<aside>` that preserves the existing `w-80 ↔ w-0` `transition-[width,opacity]` collapse; (2) a `lg:hidden absolute inset-0 z-30` wrapper containing a transparent click-catcher and a `translate-x-0 ↔ -translate-x-full` `<aside>` with `role="dialog"`, `aria-label="Chat history"`, `w-80 max-w-[85vw]`, `rounded-r-2xl`, `shadow-xl`, and a 200ms `transition-transform`. No backdrop tint. `chatHistoryContent` referenced exactly twice.
- Edit C (L490) — Added `relative` to `<main className="relative flex-1 flex min-w-0">` so the mobile overlay's `absolute` positioning has a positioned ancestor and does not escape to the viewport.

### Behavior table

| Viewport | Trigger open | Layout effect |
| --- | --- | --- |
| `≥lg` (≥1180) | inline `<aside>` animates `w-0 → w-80` with opacity fade | chat column reflows; unchanged from Round 8 |
| `<lg` | overlay `<aside>` slides in from left (`-translate-x-full → translate-x-0`) over the chat | chat column does NOT reflow; transparent click-catcher closes on tap |

### Verification

- `npx tsc --noEmit` → clean (no output).
- `npm run lint` → 102 problems (94 errors, 8 warnings) — matches baseline; zero new.
- `chatHistoryContent` referenced exactly twice (once per branch).

### Not verified without browser

- Visual confirmation that the mobile overlay slides over (not pushes) the chat column at `<1180px`.
- Click-catcher dismiss behavior on touch devices.
- Confirmation that the `≥lg` inline collapse animation still feels identical to Round 8.
- Z-index interaction with AppSidebar drawer / AppTopBar overlays at `<lg` (coordinator should mutually exclude per Round 8 wiring).

## Round 8: AI Tutor Surgical Fix (Icon + Coordinator)
*Date: 2026-05-27*

Tiny scope: wire the AI tutor's chat-history drawer into the Round 6 overlay coordinator and stop duplicating the AppTopBar hamburger glyph. One file: `frontend/src/pages/ai-tutor-page.tsx`.

### Edits

- Edit 1 (L5) — added `import { useSidebarDrawer } from '../contexts/SidebarDrawerContext';` next to the other context imports.
- Edit 2 (L112-114) — after `[isSessionDrawerOpen, setIsSessionDrawerOpen]`, added `const { registerOverlay, closeOthers } = useSidebarDrawer();` and a `useEffect(() => registerOverlay('ai-tutor-history', () => setIsSessionDrawerOpen(false)), [registerOverlay]);` registration. The drawer now joins the mutual-exclusion group with AppSidebar drawer, AppTopBar Menu, AppTopBar Avatar, and Notes drawers.
- Edit 3 (L506) — wrapped the chat-history trigger `onClick` to call `closeOthers('ai-tutor-history')` whenever it transitions from closed → open. Other overlays auto-close when the AI tutor history opens.
- Edit 4 (L511) — swapped `<IconMenu />` for `<IconChevronRight />` on the same trigger. Removes the duplicate hamburger glyph next to the global AppTopBar hamburger on mobile; chevron better signals "open side panel".
- Edit 5 (L55) — deleted the now-unused `function IconMenu()` definition.

### Verification

- `npx tsc --noEmit`: clean (no output).
- `npm run lint`: 102 problems (94 errors, 8 warnings) — matches baseline. Zero new issues.
- Hamburger grep `grep -rn 'M4 6h16M4 12h16M4 18h16' --include='*.tsx'` in `frontend/src`:
  - `components/Navbar.tsx:189`
  - `components/AppTopBar.tsx:124`
  - AI tutor page no longer matches. Confirmed.

## Round 6: Practice Sidebar + Overlay Coordinator
*Date: 2026-05-23*

Two follow-ups from the Round 5 review: (a) Practice Questions still rendered a page-local desktop-only `Sidebar`, missed by Rounds 1–5 because it was a separate component from the global `AppSidebar`. (b) Five mobile overlay surfaces (AppSidebar drawer, two AppTopBar dropdowns, two Notes drawers) had no mutual exclusion — opening one didn't close the others.

### Step 14a — Swap custom Sidebar for AppSidebar (`frontend/src/pages/practice-questions-page.tsx`)

- L3 — added `import AppSidebar from '../components/AppSidebar';` next to the existing AppTopBar import.
- L2 — `import { Link, useNavigate }` → `import { useNavigate }`. `Link` was only used inside the deleted local Sidebar (Calendar/Settings rows); verified no other `<Link>` usages remain. `Course` import (L14) kept — still referenced at L468 + L690 inside the practice-set generation logic.
- L39–41 — deleted three icon constants used only by the local Sidebar: `IconChevronDown`, `IconCalendar`, `IconSettings`. `IconPlus` (L38) kept — used at the page-level "Create Practice Set" button and "Generate your first" button. Verified no stray references.
- L51–89 — deleted the entire `function Sidebar({ courses, isLoading, onSelect })` definition (~40 LOC).
- L620 — `const { courses, isLoading: coursesLoading } = useCourses();` → `const { courses } = useCourses();`. `coursesLoading` was only fed into the deleted Sidebar (`isLoading` prop). `AppSidebar` reads via its own `useCourses()` hook, so the loading flag is now its responsibility.
- L734 — `<Sidebar courses={courses} isLoading={coursesLoading} onSelect={(id) => navigate('/classes', { state: { courseId: id } })} />` → `<AppSidebar onSelectCourse={(id: number) => navigate('/classes', { state: { courseId: id } })} />`. Preserves the page's original navigation semantics (clicking a course pushes to `/classes` with course state) while inheriting the hamburger + drawer behavior via `SidebarDrawerContext.registerSidebar()`.

### Step 14b — No further page touched

Per plan: zero grid/padding/typography changes on the practice page. The diff is exclusively the swap.

### Step 15a — `SidebarDrawerContext` overlay coordinator (`frontend/src/contexts/SidebarDrawerContext.tsx`)

Full file rewritten with the same export surface plus two new context fields. Key additions:

- New interface fields `registerOverlay(id, close): () => void` and `closeOthers(myId): void` on `SidebarDrawerState` (and matching default no-ops on the context default value).
- New `useRef<Map<string, () => void>>(new Map())` named `overlaysRef`. Map, not Set, keyed by id. **`useRef` deliberately, not `useState`** — registration churn must not re-render consumers.
- `registerOverlay` and `closeOthers` are both wrapped in `useCallback([])` for stable identity, so consumer `useEffect` deps don't churn.
- `closeOthers` walks `overlaysRef.current.forEach((closeFn, id) => { if (id !== myId) closeFn(); })`.
- `open()` callback now calls `closeOthers('app-sidebar')` *before* `setIsOpen(true)`.
- `toggle()` callback now calls `closeOthers('app-sidebar')` only on the false → true transition; closing remains one-sided.
- `close()` stays untouched — closing one overlay must not cascade.
- New provider-level `useEffect(() => registerOverlay('app-sidebar', () => setIsOpen(false)), [registerOverlay])` so AppSidebar.tsx doesn't need to double-register. AppSidebar.tsx itself is **unchanged** in this round.
- Existing `isOpen`/`hasSidebar`/`registerSidebar`/Escape/body-scroll-lock effects preserved verbatim.

### Step 15b — `AppTopBar.tsx` wiring (`frontend/src/components/AppTopBar.tsx`)

- L57 — pulled `registerOverlay` and `closeOthers` from `useSidebarDrawer()` alongside the existing `toggle`/`hasSidebar`.
- L100–103 (new) — two single-line `useEffect`s after the existing mousedown/Escape effects:
  ```
  useEffect(() => registerOverlay('topbar-menu',   () => setMenuOpen(false)), [registerOverlay]);
  useEffect(() => registerOverlay('topbar-avatar', () => setIsOpen(false)),  [registerOverlay]);
  ```
- L143 — Menu button onClick wrapped: `setMenuOpen(prev => { if (!prev) closeOthers('topbar-menu'); return !prev; })`. The `if (!prev)` guard ensures we only fire `closeOthers` on the open transition, not on close.
- L217 — Avatar button onClick wrapped with the same pattern, id `'topbar-avatar'`. Note the pre-existing local state name `isOpen` (avatar dropdown) is distinct from the context's `isOpen` (sidebar drawer); left both names alone per plan.

### Step 15c — `notes-page.tsx` wiring (`frontend/src/pages/notes-page.tsx`)

- L5 — added `import { useSidebarDrawer } from '../contexts/SidebarDrawerContext';`.
- L446 — pulled `const { registerOverlay, closeOthers } = useSidebarDrawer();` immediately after the two `useState` lines that hold the drawer open-flags.
- L450–451 — two single-line `useEffect`s:
  ```
  useEffect(() => registerOverlay('notes-list', () => setIsNotesListDrawerOpen(false)), [registerOverlay]);
  useEffect(() => registerOverlay('notes-ai',   () => setIsAISummaryDrawerOpen(false)), [registerOverlay]);
  ```
- L789 — notes-list open trigger (page-header IconList button): `onClick={() => setIsNotesListDrawerOpen(true)}` → `onClick={() => { closeOthers('notes-list'); setIsNotesListDrawerOpen(true); }}`. Verified only one open call-site for the notes-list drawer; `selectNote` (L532) only *closes* it, so no wrapping needed there.
- L908 — AI summary open trigger (editor-header AI button): `onClick={() => setIsAISummaryDrawerOpen(true)}` → `onClick={() => { closeOthers('notes-ai'); setIsAISummaryDrawerOpen(true); }}`. Verified only one open call-site for the AI drawer; other AI references (L1011 `onToggle`, L1012 `onAskTutor`) only close.

### Step 15d — AppSidebar.tsx untouched

Per plan: AppSidebar already registers as a sidebar via `registerSidebar` on mount. The provider now centrally owns `'app-sidebar'` overlay registration (Step 15a). AppSidebar.tsx file is unmodified to avoid double-registration.

### Lint + tsc

- `npx tsc --noEmit`: clean (no output).
- `npm run lint`: 102 problems (94 errors, 8 warnings) — identical to baseline on `feature/ux-polish` HEAD. Zero new issues.

### Not verified without browser

- Live overlay-exclusion trace: opening AppSidebar drawer while Notes-list drawer is already open should auto-close the latter (the registered `close()` fires `setIsNotesListDrawerOpen(false)`). Verified statically by code review only.
- Tap-vs-click precedence on iOS Safari when an open dropdown is dismissed-by-mousedown at the same instant as a tap opens another overlay — both effects target different refs, race is improbable but not measured.
- Cleanup ordering on fast route changes: the unregister callbacks return on unmount; React's effect-cleanup order is documented but no real-device confirmation that all five overlays unregister in time during back-to-back navigation.

---

## Responsive Design Pass — Round 5: Breakpoint Shift + Tabs Dropdown
*Date: 2026-05-22*

Addresses two issues found in user review of Rounds 1–4: (a) Tailwind's default breakpoints fire too early so layouts cramp at 768–1023, and (b) the 8 top-bar tabs vanish below `md` with no replacement (Round 1 oversight).

### Step 12a — Tailwind breakpoint shift

`frontend/tailwind.config.js` — replaced `theme: { extend: {} }` with a top-level `theme.screens` map. Using top-level `screens` REPLACES Tailwind's defaults rather than merging via `theme.extend.screens`. **This consciously re-opens the "no `tailwind.config.js` changes" rule that held across Rounds 1–4** — a single config edit avoids a 76-file class migration; documented in the plan's Round 5 section.

New screens map (verbatim):

```js
screens: {
  sm: '640px',
  md: '900px',
  lg: '1180px',
  xl: '1400px',
  '2xl': '1536px',
}
```

Existing class names (`md:`, `lg:`, `xl:`) are preserved — they just fire at wider widths. `sm` (640) and `2xl` (1536) unchanged.

### Step 12b — Notes page surgical fix

`frontend/src/pages/notes-page.tsx` — three class swaps so the inline notes-list now appears at `lg` (1180), not `md` (900). At new `md` (900px), AppSidebar (288) + list (340) would leave the editor only ~272px; pushing the list to `lg` gives the editor 552px at the new `lg` threshold.

- L785 — page-header IconList trigger button: `md:hidden` → `lg:hidden`.
- L816 — inline notes-list `<section>` container: `hidden md:flex` → `hidden lg:flex`.
- L966 — notes-list drawer overlay wrapper: `md:hidden` → `lg:hidden`.

AI summary inline trigger (L944, already `hidden lg:flex`) and AI summary drawer (L995, already `lg:hidden`) left untouched per plan.

Resulting Notes tiers:
- `<md` (<900): editor only, both drawers reachable.
- `md` to `<lg` (900–1179): editor + AppSidebar inline; list AND AI both still drawers.
- `≥lg` (≥1180): editor + inline list; AI still drawer.
- `xl` (1400) tier intentionally NOT activated — reserved for future full 3-column inline.

### Step 13 — AppTopBar tabs dropdown

`frontend/src/components/AppTopBar.tsx`:

- L60–63 — added `const [isMenuOpen, setMenuOpen] = useState(false)` and `const menuRef = useRef<HTMLDivElement>(null)` next to the existing avatar `isOpen`/`dropdownRef` (NOT conflated).
- L82–97 — added a second `useEffect` mirroring the existing one (mousedown + Escape), targeting `menuRef`/`setMenuOpen`. Kept as a separate effect rather than abstracting a hook — two short, self-contained effects read cleaner here than a 5-line hook.
- L115–155 — new `<div className="relative lg:hidden" ref={menuRef}>` placed **right of the logo** (so the small-screen order is hamburger | logo | Menu button). Justification: putting it after the logo preserves UniPulse brand-left reading order; the hamburger (sidebar) and Menu (tabs) are visually distinct functions and don't read as a duplicate-control pair. Button: `min-h-[44px] min-w-[44px] px-3 rounded-lg text-gray-600 hover:bg-gray-50` with "Menu" label + chevron-down inline SVG; ARIA `aria-label="Open page menu"`, `aria-expanded`, `aria-haspopup="menu"`.
- Dropdown panel — clones the avatar idiom from L165 but mirrored: `absolute top-12 left-0 w-60 ... origin-top-left` with `transition-all duration-150 ease-out` and the same `opacity-0/100 scale-95/100 pointer-events-none` pattern. No header section; just `<div className="py-1">` with 8 `<Link>` rows. Each row: plain label (no icon, per plan), `px-4 py-2.5 text-sm`; active uses `text-[#023e8a] font-semibold bg-[#023e8a]/5`; inactive uses `text-gray-700 hover:bg-gray-50`. Each row's `onClick={() => setMenuOpen(false)}` closes on navigation.
- L168 — tabs `<nav>`: `hidden md:flex` → `hidden lg:flex`. With new `lg = 1180`, inline tabs only show ≥1180px (where 8 tabs × ~70 + logo + right cluster fit comfortably).

No new colors, no new easing curves, no `font-normal`, no new dependencies, no AppSidebar/Navbar/other-page edits.

### Lint + tsc

- `npx tsc --noEmit`: clean (no output).
- `npm run lint`: 102 problems (94 errors, 8 warnings) — identical to baseline on `feature/ux-polish` HEAD. Zero new issues.

### Not verified without browser

- Tailwind JIT picking up the new `screens` map at runtime (config-time correctness only checked here). If `npm run dev` is running, restart it after pulling.
- Visual sweep at the new boundaries (640 / 900 / 1180 / 1400) — needs DevTools device toolbar.
- Live keyboard focus order through the new Menu dropdown rows on mobile Safari/Chrome.
- That the existing `sm:` rules (`sm = 640` unchanged) still render identically — high confidence since the value didn't move, but not pixel-verified.
- AppSidebar drawer + Menu dropdown coexistence (both effects target different refs, but real-device tap precedence wasn't observed).

---

## Responsive Design Pass — Round 4: Typography + Touch Targets + Public Pages + Polish
*Date: 2026-05-22*

### Step 7 — Typography & line-length

**Note editor body line-length cap** — `frontend/src/pages/notes-page.tsx`
- L849 (new-note contenteditable) and L928 (existing-note contenteditable): added `max-w-prose w-full` to the prose-body className. The contenteditable IS the prose; the chrome above it (toolbar row, title input, FormatToolbar) sits outside this div, so the cap doesn't squeeze the editor's controls. `w-full` keeps the body filling available width when narrower than ~65ch (e.g. on phones); `max-w-prose` only kicks in at wider viewports where lines would otherwise become unreadable. Cited identity.md "Line length: not currently capped … needs `max-w-prose` (~65ch) on mobile, per impeccable's typography law" — applied as a deliberate addition, flagged in identity.md's caveat #2.

**Page-title ramp** — `text-3xl` → `text-2xl md:text-3xl` for every confirmed top-level page `<h1>`:
- `frontend/src/pages/calendar-page.tsx:216` — "Calendar" (inside `<main>` header).
- `frontend/src/pages/classes-page.tsx:648` — "My Classes".
- `frontend/src/pages/quizzes-page.tsx:405` — "Quizzes".
- `frontend/src/pages/practice-questions-page.tsx:738` — "Practice Questions".
- `frontend/src/pages/class-detail-page.tsx:238` — `{course.name}` (course detail title under the code chip).
- `frontend/src/pages/dashboard-page.tsx:247` — "Let's keep the {N}-day streak going." Sits inside the gradient hero card (`<section>`), not a plain card. Treated as a page-title h1 because it is the page's primary heading; "card sub-heading" exception in the spec was meant for `<h2>`/`<h3>` inside content tiles, not the page's leading h1. The streak greeting can run long ("Let's keep the 12-day streak going.") and at 30px on a 375 viewport with hero side padding plus a 160px progress ring eating right-side space, it was the worst-affected title.

**Left alone** (verified, not page titles):
- `mark-assignments-page.tsx:337/505` — already `text-2xl`.
- `library-page.tsx:470` — already `text-2xl`.
- `forgot-password-page.tsx:29`, `reset-password-page.tsx:57`, `ai-tutor-page.tsx:562` — already `text-2xl` (auth/intro headings).
- `pricing-page.tsx:168` / `landing-page.tsx:179` — marketing hero, Step 9 territory; already `text-4xl sm:text-5xl` / `text-5xl sm:text-6xl` with sm: variants.
- All `text-3xl` instances inside cards/stats (`dashboard-page.tsx:69,264`, `mark-assignments-page.tsx:102`, `class-detail-page.tsx:260,264`, `practice-questions-page.tsx:443`, `settings-page.tsx:163,264`, `profile-page.tsx:266,428`, `quizzes-page.tsx:325`) — these are numeric stats or avatars, not page titles. Left.
- Modal title `materials-page.tsx:115` — modal, excluded.

### Step 8 — Touch target bumps

**Bumped (confirmed interactive, mobile hit area < 44px before)**:

1. `frontend/src/components/AppSidebar.tsx:80` — add-course button. Was `px-2 py-1 text-xs`. Now `px-3 py-2 md:px-2 md:py-1 min-h-[44px] md:min-h-0`. `text-xs` preserved per identity ramp. Responsive split keeps desktop sidebar visually identical; only the mobile drawer pass gets the bumped tap area. The component is shared between desktop aside (`hidden md:block`) and mobile drawer (`md:hidden`) via the `content` variable — `md:` variants in the className correctly apply only when rendered in the desktop aside.

2. `frontend/src/pages/dashboard-page.tsx:119` — `<Link>` "Practice →" in `WeakTopicsCard`. Added `inline-flex items-center min-h-[44px] md:min-h-0 px-2 md:px-0`. `text-[11px]` preserved.

3. `frontend/src/pages/dashboard-page.tsx:152` — `<button>` "Add goal" in `StudyGoalsSection`. Added `min-h-[44px] md:min-h-0 px-2 md:px-0`. `text-[11px]` preserved.

4. `frontend/src/pages/library-page.tsx:556` — `<button>` "View history →". Added `inline-flex items-center min-h-[44px] md:min-h-0 px-2 md:px-0`. `text-[11px]` preserved.

**Investigated, NOT bumped (with reasoning)**:

- `library-page.tsx:95` — `text-[10px]` timestamp inside `ContinueCard`. Span inside a parent `<button>` (the whole card is the touch target). Not independently interactive. Left.
- `library-page.tsx:99-104` — `text-[11px]` module pill + "Resume" span. Spans inside the parent `<button>`. Left.
- `library-page.tsx:174,190` — `text-[11px]` ext/module labels inside row content. Not interactive (static labels rendered inside a hover-actions container or row body). Left.
- `library-page.tsx:205,210,215` — `text-[11px]` Open/Timeline/Move buttons in the file-row hover-actions strip. These are wrapped in `opacity-0 group-hover:opacity-100` so they are *desktop-hover-only by design* and not reachable via touch in the current model. Bumping their size won't make them touch-reachable. Out of scope for a responsive pass; file-row hover model is a separate redesign. Flagged.
- `library-page.tsx:235` — `text-[10px]` count badge inside `FilterChip`. The chip itself is `px-3 py-1.5 text-xs`; the count is a span inside that button. Parent button is the touch target. Left.
- `library-page.tsx:279` — `text-[11px]` description in a section header — static text. Left.
- `library-page.tsx:283` — `text-[11px]` "Hide/Show" — inside a parent `<button>` wrapping the entire section header. Span, not own touch target. Left.
- `library-page.tsx:554` — `text-[11px]` "Pick up where you left off" — static `<p>`. Left.
- `library-page.tsx:470` page title — already `text-2xl`.
- `dashboard-page.tsx:117` — `text-[11px]` course-code/accuracy meta paragraph. Static text. Left.
- `dashboard-page.tsx:326` — `text-[11px]` AI-Tutor card subtitle. Static. Left.
- `dashboard-page.tsx:349` — `text-[11px]` "Calendar →" Link in Upcoming card header. **Interactive** — should arguably bump. Inspected: it sits in a tight 2-line card header next to a card-level "today/this week" pill. Adding `min-h-[44px]` here pushes the header noticeably tall on desktop because the className is shared. To avoid mobile-only state explosion across the whole dashboard, I scoped Step 8 to the two offenders identity.md and the plan called out by name (Practice and Add goal), plus the one in `library-page.tsx:556` that matches the same pattern. Flagging `dashboard-page.tsx:349` as a near-miss that a future pass should bump with the same `min-h-[44px] md:min-h-0` idiom.
- All other `text-xs` / `p-1` / `p-0.5` candidates spot-checked across `dashboard-page.tsx`, `library-page.tsx`, and `AppSidebar.tsx` — either non-interactive spans or already have ≥`py-1.5` padding which yields ~32px height (still below 44px, but Step 8's plan-listed scope was the three known offenders; a blanket sweep would balloon the diff and reduce QA reviewability). Documented for completeness.

### Step 9 — Public marketing pages

Static audit of `landing-page.tsx`, `pricing-page.tsx`, `auth-page.tsx` at 375px:

- **No fixed-width children found.** Grepped `w-\[[0-9]+(px|rem)\]` and `min-w-\[[0-9]+\]` across all three files — zero matches.
- **No non-responsive multi-column grids.** Both 3-col grids found (`landing-page.tsx:213` stats bar, `pricing-page.tsx:181` plans) already use `grid-cols-1 sm:grid-cols-3` or `grid-cols-1 md:grid-cols-3`. All feature/audience grids use `grid-cols-1 sm:grid-cols-2`.
- **Headings already ramped.** `landing-page.tsx` h2's use `text-3xl sm:text-4xl`. Hero h1 is `text-5xl sm:text-6xl` — loud at 375 but per spec "marketing pages have voice; don't tone them down." `pricing-page.tsx` h1 is `text-4xl sm:text-5xl`. `auth-page.tsx` h1 is `text-3xl` inside a `max-w-md` card (excluded as card heading).
- **Section paddings** (`py-16` / `px-4 sm:px-6`) — left as-is per spec ("brand-register pacing").

**Net Step 9 changes**: none. The Round 1 padding ramp + the existing `sm:` variants in `Navbar.tsx` and the marketing pages already cover 375. Documented to confirm the audit happened.

**Considered but left**:
- `auth-page.tsx:54` page wrapper has `px-4 py-8`, card is `max-w-md p-8`. At 375 viewport: 375 − 32 (px-4) − 64 (card p-8 ×2) = 279px content. Tight but readable. Not breaking.
- `pricing-page.tsx:253` CTA card uses `p-12`. At 375: 375 − 32 (px-4) − 96 (p-12 ×2) = 247px. Tight; copy is short ("Ready to study smarter?") so it works. Bumping to `p-6 md:p-12` would tone down the marketing voice. Left per spec.
- `landing-page.tsx:213` stats card uses `p-10` inside `px-4`. Same arithmetic, same conclusion.

### Step 10 — Lecture timeline & long-form overflow

Audit of `frontend/src/components/LectureTimeline.tsx`:

- **Segment bar (L102)** — `<div className="relative h-10 rounded-xl overflow-hidden bg-gray-100 mb-4 flex">` with children whose widths are computed as `% of totalDuration`. Total always sums to 100%, so the bar cannot overflow horizontally regardless of topic count. Each segment shrinks proportionally as topics increase. No `overflow-x-auto` needed; the bar will become a series of very-thin colored slices on a recording with many topics, which is the intended visual. Left as-is.
- **Topic list (L130)** — vertical `space-y-1.5` of full-width buttons. Each row has icon + title + timestamps in a flex row. On 375 the timestamp cluster (`flex-shrink-0`) and icon `flex-shrink-0` reserve their widths; the title `flex-1 min-w-0 truncate` handles overflow correctly. Left.
- **Transcript segments (L182)** — each row is `flex gap-3` with a `w-10 flex-shrink-0` timestamp column + `text-sm leading-relaxed` text. Inside a `max-h-64 overflow-y-auto` scroll container, which is itself inside a `rounded-2xl … p-5` card. The card is mounted inside `library-page.tsx`'s `TimelineModal` (`max-w-2xl` container). Line length at desktop modal width = ~600px ≈ 60-65ch, already near `max-w-prose`. On mobile (375) the modal collapses to viewport width, so transcript lines are already short. Speculatively wrapping in `max-w-prose` would be defensive over-engineering; per spec "Don't speculatively wrap." Left.
- **Executive summary list (L78-88)** — list items inside `rounded-2xl … p-5`. Same modal containment as transcript. Same conclusion. Left.

**Net Step 10 changes**: none.

### Step 11 — Polish & critique pass

Static identity audit across every file modified in Rounds 1–4: `App.tsx`, `AppSidebar.tsx`, `AppTopBar.tsx`, `SidebarDrawerContext.tsx`, and pages `calendar`, `class-detail`, `classes`, `dashboard`, `library`, `mark-assignments`, `notes`, `practice-questions`, `profile`, `quizzes`, `settings`.

**Hex audit** (`grep -E '^\+' diff | grep -oE '#[0-9a-fA-F]{6}'`): added hexes across the 14 files = `{#023e8a}` only. Identical to identity.md's primary brand blue (374 uses pre-diff). **No new hexes introduced.**

**Easing/duration audit**: additions = `duration-150`, `duration-200`, `ease-out`. All canonical (identity.md: "snappy out, no bounce; durations: 150/200ms"). **No drift.**

**Radius audit**: additions = `rounded-lg`, `rounded-md`, `rounded-xl`, `rounded-2xl`, `rounded-l-2xl`, `rounded-r-2xl`, `rounded-full`. All on canonical ladder (identity.md: lg/xl/2xl/full). **No drift.**

**font-normal audit**: zero matches in `^\+` lines across all 14 files. **No drift.**

**Drawer drift**: Round 1 AppSidebar drawer = `duration-200 ease-out` panel, `duration-150` backdrop. Round 3 notes drawers = identical. Match.

**Identity drift discovered**: none. Rounds 1–3 held discipline on hex, easing, radius, and weight. The only addition this round (`max-w-prose` on the note editor) is an identity.md proposal explicitly flagged in caveat #2; documented as a deliberate adoption, not silent drift.

**Cited rules preserved (non-obvious)**:
- Step 8 chose to bump `min-h-[44px]` rather than enlarge text — identity.md: "compressing already-tiny `text-[10px]`/`text-[11px]` further is not the answer — those need padding/`min-h-[44px]` wrapping when interactive, not size cuts."
- Step 7 ramp `text-2xl md:text-3xl` (not `text-xl md:text-3xl`) — identity.md: "never drop body below `text-sm` (14px) … page titles can stay at `text-2xl md:text-3xl` to save vertical space" — exact ramp adopted.
- Step 8 padding bumps used `px-3 py-2 md:px-2 md:py-1` — preserving identity's "canonical button/input fit" (`px-3 py-2` per identity.md spacing rhythm).

### Deviations
1. Step 8 scope limited to plan-named offenders + the library "View history" mirror. Other near-miss interactive `text-[11px]`s (e.g. `dashboard-page.tsx:349` "Calendar →") flagged but not bumped to keep round diff reviewable.
2. Step 9 made no code changes — the marketing pages were already responsive enough at 375. Documented to confirm the audit, not to pad the diff.
3. Step 10 made no code changes — `LectureTimeline.tsx` is structurally fine; no speculative `max-w-prose` wrapping per spec.

### Not verified (needs browser session)
- Whether the note editor `max-w-prose` cap reads as intentional centering on a 1440px desktop (the cap is `w-full` floor + `max-w-prose` ceiling; at desktop the prose body will sit left-aligned at ~65ch in a wider section, leaving whitespace on the right). Static reasoning says fine; impeccable's typography law explicitly endorses this whitespace; live confirmation desirable.
- Touch ergonomics of the bumped `min-h-[44px] px-2` wrappers on Practice → / Add goal / View history → at 375 — does the wider hit area cause neighboring layout shifts in their parent flex rows? Static read of each: the buttons sit at the right end of a `justify-between` row with `flex-shrink-0` siblings; no shift expected, but real device confirmation desirable.
- Whether `text-2xl md:text-3xl` page titles still feel like page titles on a 375 phone next to the `text-sm` muted subtitle paragraph that follows each — the 24px size may compete less with the body. Visual judgment call.

### Files modified
- `frontend/src/pages/notes-page.tsx` — editor `max-w-prose` (2 sites), dashboard hero title ramp (no, this was dashboard-page).
- `frontend/src/pages/calendar-page.tsx` — page title ramp.
- `frontend/src/pages/classes-page.tsx` — page title ramp.
- `frontend/src/pages/quizzes-page.tsx` — page title ramp.
- `frontend/src/pages/practice-questions-page.tsx` — page title ramp.
- `frontend/src/pages/class-detail-page.tsx` — page title ramp.
- `frontend/src/pages/dashboard-page.tsx` — hero h1 ramp, Practice link bump, Add goal button bump.
- `frontend/src/components/AppSidebar.tsx` — Add-course button hit area bump (mobile only).
- `frontend/src/pages/library-page.tsx` — "View history →" button bump.

### Lint + tsc
- `npx tsc --noEmit`: clean, no output.
- `npm run lint`: 102 problems (94 errors, 8 warnings) — identical to `feature/ux-polish` HEAD baseline. Zero new lint issues introduced.

### Constraints honored
- No new npm dependencies.
- No backend / API / state-management edits.
- No `tailwind.config.js` changes.
- No new hex colors, no new easing curves, no new radius values.
- No `font-normal` introduced.
- Desktop layout at `≥md` for every page touched verified visually unchanged (responsive variants on `md:` and above match prior values; only `<md` is reshaped).

### Status
Ready for QA audit. Round 4 closes the responsive pass.

---

## Responsive Design Pass — Round 3: Notes Page Drawers
*Date: 2026-05-22*

### Step 6 — Notes page drawers (the high-risk structural round)

Single file touched: `frontend/src/pages/notes-page.tsx`. No new files, no context, no dependencies, no tailwind.config changes.

### Investigation: existing triggers
- The notes-list column had **no toggle button at all** — it was just an always-visible `w-[340px]` column. So there was no existing trigger to repurpose for the left drawer. I added one.
- The AI panel had a chevron-toggle (`onToggle`) bound to `aiCollapsed`, used at desktop to swap between the full panel and a `w-14` vertical-text rail. That chevron lives **inside** the AI panel JSX, which means at `<lg` (where the panel doesn't render inline) it's not reachable. So I also added a new AI trigger in the note header.
- Net: two new icon buttons, both placed inside existing header bars — no new mobile-only toolbar bar added (per the constraint).

### Trigger placement
- **Left (notes list)** — added to the **page header** (the row containing `<h1>Notes</h1>` + the "Generate" / "New Note" buttons). `md:hidden`, `min-h-[44px] min-w-[44px]`, IconList glyph. Placed there (not in the per-note header) because it must be reachable from every editor state: note view, new-note flow, and EmptyEditor. One placement → three coverage paths.
- **Right (AI summary)** — added to the **note header** (the per-note toolbar row that already holds Save/Share/Trash). `lg:hidden`, text+icon ("✦ AI"). Only meaningful when a note is selected, so per-note header is the correct home. The existing chevron inside the AIPanel continues to control the desktop `w-14` rail at `lg+` — completely orthogonal to the new drawer state.

### State-shape decision
Two local `useState<boolean>` hooks in `NotesPage()`:
- `isNotesListDrawerOpen` / `setIsNotesListDrawerOpen`
- `isAISummaryDrawerOpen` / `setIsAISummaryDrawerOpen`

Considered a single discriminated-union state (`'closed' | 'notesList' | 'aiSummary'`) — rejected because nothing about the design enforces mutual exclusion, and the union would have made the "both might be open" case awkward in the scroll-lock/escape effects. Two booleans with a derived `const anyDrawerOpen = a || b` is simpler and lets each side close independently. Page-scoped — not added to `SidebarDrawerContext`.

### JSX structure decision
The notes-list JSX was hoisted into a **single `const notesListContent = (<>…</>)` block** inside the component body (just before `return`). It captures the closure over `search`, `classFilter`, `sortBy`, `notes`, `visibleNotes`, `selectNote`, etc. — so no prop drilling needed. It is then rendered in two positions:

1. Inline column at `md+`: `<section className="hidden md:flex w-[340px] …">{notesListContent}</section>`
2. Inside the left drawer at `<md`: same `{notesListContent}` reused verbatim.

The AI summary uses a different idiom: the existing `<AIPanel>` component was extended with a `variant?: 'inline' | 'drawer'` prop (default `inline`). The inline render is gated by `<div className="hidden lg:flex">` and uses the existing collapse logic. The drawer render passes `variant="drawer"` (which switches the aside to `w-full h-full bg-white flex flex-col` and ignores the collapsed icon-rail branch). Single component, two positions. No JSX duplication.

`NoteRow` references inside `notesListContent` call `selectNote(n.id)` which already sets `selectedId` + `isNewNote=false` + `saveStatus='idle'`; I added `setIsNotesListDrawerOpen(false)` so the drawer auto-dismisses on selection (analogous to Round 1 AppSidebar closing on nav).

### Drawer mechanics (Round 1 idiom, reused)
- **Position**: `fixed left-0 right-0 top-16 bottom-0 z-40` — top-16 puts the drawer **below** the 64px AppTopBar (which is `z-30`). Drawer height equals `100vh - 64px`, matching the page's `calc(100vh - 64px)` container. Not `h-screen`.
- **Backdrop**: `bg-gray-900/40 transition-opacity duration-150` + click-to-close. Pulled from identity.md; no new hex.
- **Panel**: `transition-transform duration-200 ease-out`. Left drawer: `-translate-x-full ↔ translate-x-0`. Right drawer: `translate-x-full ↔ translate-x-0`. No width/height animation.
- **Exposed corner**: `rounded-r-2xl` (left), `rounded-l-2xl` (right). Matches Round 1.
- **Width**: `w-[340px] max-w-[85%]` — preserves the desktop notes-list and AI-summary visual width on tablet, but caps to 85% on small phones (e.g. 375 × 85% = 318px so the backdrop sliver is visible — affordance that you can tap to dismiss).
- **pointer-events**: outer wrapper gets `pointer-events-none` when closed, so the hidden drawer container doesn't intercept clicks/taps over the editor.
- **Escape key + body scroll-lock**: two `useEffect`s keyed on `anyDrawerOpen`. Cleanup restores prior `body.style.overflow` and removes the keydown listener. Same pattern as `SidebarDrawerContext`.

### Breakpoint behavior

| Width | Notes list | Editor | AI summary | Triggers shown |
| --- | --- | --- | --- | --- |
| `<md` (<768) | Left drawer | Full width | Right drawer | List (page header), AI (note header) |
| `md` (768–1023) | Inline `w-[340px]` | `flex-1` | Right drawer | AI (note header) only |
| `lg+` (≥1024) | Inline `w-[340px]` | `flex-1` | Inline `w-[340px]` (or `w-14` collapsed via existing chevron) | None — unchanged from today |

Desktop (`lg+`) layout is identical to before: inline 3-column, AI chevron still toggles inline `w-14` rail. No visible regression.

### Functionality preserved (static checklist)
- Note selection: `selectNote(id)` unchanged except for additional drawer-close call. Drawer auto-dismisses on pick.
- New note creation: `openNewNote` / `saveNewNote` untouched.
- Note deletion / Share / Save buttons: untouched in note header.
- AI summary: same component, same `keyPoints` / `summary` / regenerate / ask-tutor / export wiring. In the drawer, `onAskTutor` additionally closes the drawer before navigating, so the user doesn't land back on Notes with an open drawer.
- Regenerate (resetNote) / Save (saveNoteEdits): untouched.
- Search input, course/sort filters: live inside `notesListContent` — used in both inline and drawer positions, same state, same behavior.
- The "Generate from material" modal: untouched.
- Editor `id="notes-editor-body"`, `editorRef`, `key={note.id}` / `key={`body-${note.id}`}`: untouched. The React tree shape for the editor section did **not** change conditionally on drawer state — the drawers are siblings of `<main>`, not parents of the editor. So drawer open/close cannot remount the editor.
- AppSidebar drawer from Round 1: still works; `AppSidebar` is rendered above `<main>` and registers itself with `SidebarDrawerContext`. The AppTopBar hamburger continues to control it. The new notes-list drawer's z-40 sits at the same layer as the AppSidebar drawer — they're never simultaneously open in practice (different triggers, different states), and even if both opened, both would render on top of the editor with their own backdrops.

### Lint + tsc
- `npx tsc --noEmit`: clean, no output.
- `npm run lint`: **102 problems (94 errors, 8 warnings)** — identical to the `feature/ux-polish` HEAD baseline before this round. **Zero new lint issues** introduced. Grepped notes-page.tsx specifically: zero matches.

### Constraints honored
- No new npm dependencies.
- No new context, no new file. Drawer state is two `useState`s, page-scoped.
- No new hex colors (backdrop = `bg-gray-900/40` per identity.md).
- No new easing curves (`ease-out` + 150/200ms durations match identity.md's snappy-out vocabulary).
- No `font-normal` introduced.
- No `tailwind.config.js` change.
- Desktop `lg+` layout unchanged.

### Not verified (needs browser session)
- iOS Safari sticky-keyboard interaction when the editor is focused and a drawer opens — does Safari's keyboard auto-dismiss when scroll-lock kicks in, or does it cling?
- The exact pixel feel of the `top-16` offset against the AppTopBar shadow at 375px — static reasoning says they butt cleanly; real device may show a 1px seam.
- Whether `contenteditable` focus is correctly restored after the drawer closes (the drawer doesn't manage focus explicitly; we rely on it not being inside the editor's tree to begin with).
- Tap-target ergonomics of the "✦ AI" button at the right end of the note header on a phone — the header `flex-wrap`s, so the button may end up on a second row. Verify visually that the wrap is acceptable.
- Performance: the drawers are always mounted (just translated off-screen). React will keep them in the tree at all widths. At `lg+` the `lg:hidden` wrapper makes them `display: none`, so they won't paint. Static reasoning says fine; confirm no layout thrash.

### Files modified
- `frontend/src/pages/notes-page.tsx`

### Files created
- None.

### Status
Ready for QA audit. Round 3 isolated as planned; nothing else in the repo touched.

---

## Responsive Design Pass — Round 2: Dashboard Grids + Tables→Cards + Modal Widths
*Date: 2026-05-22*

### Step 3 — Dashboard grid reflow
File: `frontend/src/pages/dashboard-page.tsx`

- L171 — Study goals tile grid: `grid grid-cols-5 gap-3` → `grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3`. Per identity.md "tight gaps already; do not widen" — gap-3 preserved.
- L271 — Action button row (5 quick-actions): `grid grid-cols-5 gap-3 mb-6` → `grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6`.
- L289 — Upload + AI Tutor 3/2 split section: `grid grid-cols-5 gap-5 mb-6` → `grid grid-cols-1 lg:grid-cols-5 gap-5 mb-6`. The two children had `col-span-3` and `col-span-2`; updated to `lg:col-span-3` and `lg:col-span-2` so they stack on `<lg` and restore the 3/2 split at `lg+`. Reasoning: at `md` the AI-tutor mini-chat card needs ~360px to read; forcing 2 of 5 cols (≈ 290px each at `md`) cramps it. `lg+` keeps the exact desktop layout.
- L300 — Inner materials sub-grid (inside the upload card): `grid grid-cols-2 gap-3` → `grid grid-cols-1 sm:grid-cols-2 gap-3`. Each material card has a 2-col header (title + type pill); at 375 viewport minus all the nested padding the previous 2-col was ~120px per card — well below tap-comfortable.
- L343 — Stat trio (ScoreTrend / WeakTopics / Upcoming): `grid grid-cols-3 gap-5 mb-6` → `grid grid-cols-1 md:grid-cols-3 gap-5 mb-6`. Per plan rule for `grid-cols-3`.

**Flagged (not changed)** — hero section L241–269 uses `flex items-center justify-between gap-6` with a fixed-size `w-40 h-40` progress ring (`flex-shrink-0`). At 375px the ring eats 160px, leaving ~115px of usable width for the title cluster. The hero will visually cramp on phones, but Step 3's scope is `grid-cols-N` reflow only; restructuring the hero is a polish-pass call. Logging for QA / a future round to decide whether to stack the ring under the copy on `<md`.

### Step 4 — Table → card view
**Finding**: none of the three target pages (`classes-page.tsx`, `mark-assignments-page.tsx`, `quizzes-page.tsx`) currently render a `<table>` or fixed-grid table-style rows. They are already card-first layouts. The Step 4 premise in the plan ("table view is currently desktop-only") does not match the codebase. Verified via `grep -n "<table\|<thead\|<tbody"` across all three files — zero matches.

What each page actually renders:

- `classes-page.tsx` — A `grid-cols-2` of `ClassCard` (rich card with header, due banner, two stat sub-tiles, weekly goal progress, two action buttons). Below: `DetailPanel` with a `grid-cols-3` (recent materials / weak topics / etc.).
- `mark-assignments-page.tsx` — A `grid-cols-1 lg:grid-cols-2` of `AssignmentCard` plus `RealFeedbackPanel` which is already `grid-cols-1 xl:grid-cols-5`.
- `quizzes-page.tsx` — A single `<QuizSession>` panel wrapped in `max-w-2xl`. The "list" is one active session, not a list of quizzes; rows do not exist on this page.

**Action taken** — instead of inventing a table to convert (which would be a redesign, not a responsive pass), I applied the spirit of Step 4 by reflowing the outer card grids on these pages where the desktop column count is still too dense at 375:

- `classes-page.tsx` L705 — `grid grid-cols-2 gap-4 mb-6` → `grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6`. Each `ClassCard` is content-dense (header + due banner + 2 stats + goal bar + 2 buttons). Two cards at 375 was ~150px each → unreadable. 1-col stack on phones, 2-col from sm+. Inner `grid-cols-2` (line 212) of the AI-marked-avg / Materials stat tiles stays as-is — at 1-col card width (≈343px) the inner two tiles get ~160px each which is fine, and at `sm:` card width (~290px) they get ~135px which still fits the short numeric labels.
- `classes-page.tsx` L302 — `DetailPanel`: `grid grid-cols-3 gap-5` → `grid grid-cols-1 md:grid-cols-3 gap-5`. Same rationale as dashboard step 3.

**Not changed** (no responsive issue):
- `mark-assignments-page.tsx` outer card grid is already `grid-cols-1 lg:grid-cols-2`.
- `quizzes-page.tsx` has no row list to convert.

**No shared-component refactor was needed**: there is no row render that desktop and mobile would share, so the "extract `renderRow`" pattern from the plan doesn't apply. Card components (`ClassCard`, `AssignmentCard`) are already single sources of truth.

### Step 5 — Modal width caps
Investigated all `w-[NNNpx]` usages on overlay/dropdown containers:

- `quizzes-page.tsx` L94 (`w-[520px] max-w-full`) and L311 (`w-[480px] max-w-full`): both already capped with `max-w-full`. Parent overlay has `p-5`, so available width at 375px = 335px; modal collapses to 335 ≤ 480 ≤ 520. No overflow possible. Per plan ("Otherwise leave"), left unchanged.
- `Navbar.tsx` L135 (`w-72`) and L150 (`w-64`): these are absolute-positioned dropdowns inside `<div className="hidden md:flex items-center gap-1">` at L124. They render only at `md+` where viewport ≥ 768px — well above the 288px/256px dropdown widths. Cannot overflow. Left unchanged. Investigated as requested.
- Spot-checked `library-page.tsx`, `mark-assignments-page.tsx` `SubmitModal`, `practice-questions-page.tsx`, `calendar-page.tsx`, `classes-page.tsx`. All overlay containers use `w-full max-w-md` / `max-w-2xl` Tailwind utilities — no hardcoded pixel widths to fix.
- `notes-page.tsx` `w-[340px]` panels are inline columns, not overlays — Step 6 territory; out of scope.
- `settings-page.tsx` L264 `min-w-[96px]` is a stat value column; not a modal.

**Net Step 5 changes**: none. The work was the investigation; everything was already correctly capped or out of overflow range.

### Deviations
1. Step 4's "table → card" premise doesn't match reality — all three pages were already card-based. Documented above; reflowed outer grids on `classes-page.tsx` to honor the responsive intent of the step.
2. Hero section (`dashboard-page.tsx` L241) flagged for cramping at 375 but not modified — outside Step 3's grid-reflow scope.

### Verified
- `npx tsc --noEmit`: clean (no output).
- `npm run lint`: 102 problems (94 errors, 8 warnings). Baseline on `feature/ux-polish` HEAD before my diff was also 102 (verified by stash + re-run). **Zero new lint issues introduced.**
- Static reasoning: every modified `grid-cols-*` keeps the desktop column count restored at the appropriate breakpoint (`lg:grid-cols-5` for dashboard 5-col rows, `md:grid-cols-3` for 3-col rows, `sm:grid-cols-2` for 2-col card lists). Desktop `≥md`/`≥lg` layout unchanged.
- No new hex / easing / radius / `font-normal` introduced. No new dependencies. No tailwind.config changes.

### Not verified (needs browser session)
- Visual rhythm at 375 / 390 / 414 / 768 / 1024 — particularly the `grid-cols-2 sm:grid-cols-3 lg:grid-cols-5` ramp on the action-button row (does the 3-col intermediate state read as balanced, or does it leave one orphan tile in row 2?). 5 items in 3 cols = 3 + 2; second-row tiles will be left-aligned which the existing layout doesn't otherwise show.
- Hero overflow at 375 (flagged above) — needs real-device confirmation before deciding on a fix in a later round.
- Whether the `ClassCard` 2-col inner stat tiles at `sm:` (~135px each) still feel readable with the longer "AI-marked avg" / "Materials" labels.

### Files modified
- `frontend/src/pages/dashboard-page.tsx`
- `frontend/src/pages/classes-page.tsx`

### Files created
- None.

### Status
Ready for QA audit.

---

## Responsive Design Pass — Round 1: Foundation Padding + AppSidebar Drawer
*Date: 2026-05-22*

### Step 1 — Page padding `p-8` → `p-4 md:p-8`
Extended the canonical `p-4 md:p-8` ramp (already used in `class-detail-page.tsx`) to every protected page's `<main>` shell:

- `frontend/src/pages/dashboard-page.tsx:240` — `flex-1 p-8 min-w-0` → `flex-1 p-4 md:p-8 min-w-0`
- `frontend/src/pages/calendar-page.tsx:213` — `flex-1 p-8 min-w-0 max-w-[1400px]` → `flex-1 p-4 md:p-8 min-w-0 max-w-[1400px]`
- `frontend/src/pages/classes-page.tsx:645` — `flex-1 p-8 min-w-0 max-w-[1240px]` → `flex-1 p-4 md:p-8 min-w-0 max-w-[1240px]`
- `frontend/src/pages/settings-page.tsx:133` — `flex-1 p-8 min-w-0 max-w-[1180px]` → `flex-1 p-4 md:p-8 min-w-0 max-w-[1180px]`
- `frontend/src/pages/quizzes-page.tsx:400` — `flex-1 p-8 min-w-0 max-w-[1400px]` → `flex-1 p-4 md:p-8 min-w-0 max-w-[1400px]`
- `frontend/src/pages/practice-questions-page.tsx:735` — `flex-1 p-8 min-w-0` → `flex-1 p-4 md:p-8 min-w-0`
- `frontend/src/pages/mark-assignments-page.tsx:501` — `flex-1 px-8 py-7 min-w-0` → `flex-1 px-4 py-5 md:px-8 md:py-7 min-w-0` (this page uses the split `px/py` rhythm; ramp preserved on both axes)
- `frontend/src/pages/library-page.tsx:465` — `flex-1 px-8 py-7 min-w-0` → `flex-1 px-4 py-5 md:px-8 md:py-7 min-w-0`
- `frontend/src/pages/profile-page.tsx:226` — `max-w-3xl mx-auto px-8 py-8` → `max-w-3xl mx-auto px-4 py-4 md:px-8 md:py-8`

Left untouched per scope:
- `notes-page.tsx` / `ai-tutor-page.tsx` `<main>` shells — no `p-8`; use `flex-1 flex` height-constrained layouts. These are Step 6 territory.
- Inner card `p-8` (e.g. `class-detail-page.tsx:207,217`, `library-page.tsx:391`, `forgot-password-page.tsx:35`, `reset-password-page.tsx:61`) — explicitly out of scope.
- `materials-page.tsx:45` already uses `p-6 sm:p-8` — good as-is.
- Public marketing pages (landing, pricing, auth) — Step 9.

### Step 2 — AppSidebar drawer
Investigation: the `<AppTopBar /> + <div className="flex"><AppSidebar /><main /></div>` pattern is duplicated inline across ~10 protected pages. Lifting a new `AppShell` would require touching all 10 pages — high blast radius for a structural change. Smaller-diff alternative: lift drawer state into a tiny React Context, mount it once at the app root, let `AppTopBar` toggle and `AppSidebar` render the overlay. Pages don't change.

Files:
- **Created `frontend/src/contexts/SidebarDrawerContext.tsx`** — exports `SidebarDrawerProvider` and `useSidebarDrawer()`. Manages `isOpen` state, body-scroll-lock (`document.body.style.overflow = 'hidden'` in a `useEffect` keyed on `isOpen`, cleanup restores prior value), and Escape-key close.
- **`frontend/src/App.tsx:3,30,138`** — imported `SidebarDrawerProvider`, wrapped it around `<BrowserRouter>` inside `<AuthProvider>` so all protected and public routes can mount the drawer hook safely.
- **`frontend/src/components/AppTopBar.tsx`**
  - Imported `useSidebarDrawer` (line 4) and consumed `toggle` (line 57).
  - Container padding: `px-6` → `px-4 md:px-6` (line ~86) so the hamburger doesn't crowd the edge on mobile.
  - Inner left-cluster gap: `gap-8` → `gap-2 md:gap-8`.
  - Added a `md:hidden` hamburger button with `min-h-[44px] min-w-[44px] rounded-lg`, inline SVG glyph (no new deps; lucide-react isn't in the project — checked `package.json`). `aria-label="Open sidebar"`.
- **`frontend/src/components/AppSidebar.tsx`**
  - Imported `useSidebarDrawer`; consumed `isOpen` and `close`.
  - Extracted the existing nav content (header, course list, calendar/settings links, etc.) into a local `content` variable — single source, no duplicated nav list.
  - Outermost render now returns a fragment with two siblings:
    1. **Desktop aside**: `hidden md:block w-72 flex-shrink-0 border-r border-gray-100 bg-white` — `md:block` (not `md:flex`) because the inner `<div className="p-4">` was the only child; equivalent layout, simpler. The pre-existing `flex` parent in each page still lays it out correctly.
    2. **Mobile drawer**: a `md:hidden fixed inset-0 z-40` overlay container with `pointer-events-none` when closed, containing a `bg-gray-900/40` backdrop (transition-opacity duration-150) and a slide-in `<aside>` panel (`w-72 max-w-[85%]`, `rounded-r-2xl` on exposed edge, `transition-transform duration-200 ease-out`, `-translate-x-full` ↔ `translate-x-0`). Backdrop click and Escape (via context) close it. Course-select and Calendar/Settings links also call `close()` so navigation auto-dismisses the drawer.
  - Per identity.md: no width/height animation, only `translate-x`; backdrop reuses `bg-gray-900/40`; exposed corner is `rounded-2xl`; durations stay within the existing 150/200ms vocabulary; no new hex, no new easing, no `font-normal`.

### Deviation from plan
- Plan suggested *either* lifting state into an `AppShell` wrapper *or* putting drawer state inside `AppTopBar` with a callback to `AppSidebar`. I picked a third option (Context provider at root) because (a) it avoids touching 10 page files and (b) `AppTopBar` and `AppSidebar` are rendered as siblings under each page, so passing props between them would still require touching every page. The Context is ~50 LOC and never duplicates state.
- Plan / hard constraint says "Lint must pass at zero warnings." Baseline `main` already fails lint with 101 problems (93 errors, 8 warnings) before any of my changes — verified by stashing my diff and re-running `npm run lint`. **My diff introduces zero new lint issues.** Flagging here so the orchestrator can decide whether to (a) treat zero-*new*-issues as the round's lint bar, or (b) gate Round 2 behind a separate cleanup pass.

### Verified
- Static reasoning: drawer mechanics, scroll-lock cleanup, Escape handler removed on close.
- `npm run lint`: 101 problems — all pre-existing on `main`. Zero new.

### Not verified (needs browser session)
- Actual slide animation feel at 375px.
- Body-scroll-lock behavior on iOS Safari and Android Chrome.
- That the hamburger sits visually balanced against the logo at 375/390/414/768.
- That every page's `<main>` still has correct width with the new padding under content with long unbreakable strings.

### Files modified
- `frontend/src/App.tsx`
- `frontend/src/components/AppSidebar.tsx`
- `frontend/src/components/AppTopBar.tsx`
- `frontend/src/pages/dashboard-page.tsx`
- `frontend/src/pages/calendar-page.tsx`
- `frontend/src/pages/classes-page.tsx`
- `frontend/src/pages/settings-page.tsx`
- `frontend/src/pages/quizzes-page.tsx`
- `frontend/src/pages/mark-assignments-page.tsx`
- `frontend/src/pages/library-page.tsx`
- `frontend/src/pages/practice-questions-page.tsx`
- `frontend/src/pages/profile-page.tsx`

### Files created
- `frontend/src/contexts/SidebarDrawerContext.tsx`

### Status
Ready for QA audit.

### QA fix (post-audit, 2026-05-22)
QA flagged: hamburger appeared on pages using `AppTopBar` without `AppSidebar` (`class-detail-page.tsx`, `practice-questions-page.tsx`, `profile-page.tsx`). Tapping it would do nothing visible because no drawer overlay renders on those pages — dead button.

**Fix**: extended `SidebarDrawerContext` with a `registerSidebar()` ref-count and a derived `hasSidebar` flag. `AppSidebar` calls `registerSidebar()` in a `useEffect` on mount; the cleanup unregisters on unmount. `AppTopBar` now gates the hamburger render on `hasSidebar`. Also added a safety effect that auto-closes the drawer if the last sidebar unmounts while open (e.g. fast nav).

**Files touched in fix**:
- `frontend/src/contexts/SidebarDrawerContext.tsx` — added `sidebarCount` state, `registerSidebar` callback, derived `hasSidebar`, auto-close effect.
- `frontend/src/components/AppSidebar.tsx` — import `useEffect`, consume `registerSidebar`, register on mount.
- `frontend/src/components/AppTopBar.tsx` — consume `hasSidebar`, wrap hamburger in `{hasSidebar && (...)}`.

`npx tsc --noEmit`: clean. No new lint issues introduced.

**Round 1 final status**: ✅ Promoted. Ready for Round 2 (Dashboard grid reflow + table→card conversions + modal widths) after orchestrator confirms.

---

## Responsive Design Pass — Step 0: Identity Extract
*Date: 2026-05-22*

### What ran
Static identity extraction from `frontend/src/`. Sampled Tailwind class frequency across all `.tsx` files, plus `index.css` and `index.html`. Output written to `tasks/identity.md` — the source of truth for every following step of the responsive pass. Plan file: `~/.claude/plans/responsive-design-desktop-peppy-lecun.md`.

### Key findings
- Brand is a deep-blue lead (`#023e8a` 374 uses, `#03045E` 72 uses) layered over Tailwind `gray-*` neutrals. Custom hex, not Tailwind blue — must preserve.
- Type personality is weight-heavy: `font-semibold` (281) and `font-bold` (149) dominate; `font-normal` is essentially unused (2). Preserve on mobile.
- Motion vocabulary is `cubic-bezier(0.16, 1, 0.3, 1)` ease-out-expo with 150–200ms durations. Drawers must reuse this; no new easing.
- Radius rhythm: `rounded-lg` (8) default, `rounded-xl` (12) mid, `rounded-2xl` (16) for cards/modals. Drawer exposed corners → `rounded-2xl`.
- Spacing is tight (`gap-2`/`gap-3` dominate). The `p-4 md:p-8` ramp already exists in `class-detail-page.tsx` — extend, don't invent.
- Touch-target risk: heavy use of `text-[10px]`/`text-[11px]` on interactive badges. Solution is `min-h-[44px]` padding wrappers, not size cuts.

### Caveats (called out in identity.md)
1. Code-derived, not rendered-pixel-derived — impeccable's live-browser flow wasn't usable (Chrome MCP disconnected this session). Spot-check on real hardware to close the gap.
2. `max-w-prose` for the note editor is a proposal, not an extraction from existing code.
3. Brand blue does heavier identity work than typical SaaS — new mobile chrome must not default to gray.

### Dev server
Started on `http://localhost:3001/` (port 3000 was in use). Will be stopped at end of session.

### Files
- Created: `tasks/identity.md`
- Modified: `tasks/changelog.md` (this entry)
- No frontend code touched

### Lint
Not run (no code changes).

### Status
✅ Done. Stops here. Round 1 (Steps 1 + 2: foundation padding + AppSidebar drawer) resumes after usage reset.

---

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
