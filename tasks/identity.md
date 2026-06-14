# UniPulse Visual Identity

Extracted from the desktop app on 2026-05-22 to anchor the responsive design pass. Source: static code analysis of `frontend/src/` (Tailwind class frequency, `index.css`, `index.html`). The impeccable live-browser flow wasn't available this session (Chrome MCP disconnected), so this is code-derived, not rendered-pixel-derived — caveat noted in changelog.

**Register**: product (app UI that serves a workflow), not brand (marketing). Every responsive choice must read as the same product, just adapted to a smaller surface.

---

## Color

A custom brand palette layered over Tailwind's `gray-*` neutrals. Brand colors are inline hex; neutrals are Tailwind utility classes.

**Brand (custom hex, in order of usage):**
- `#023e8a` — primary deep blue (374 uses). The dominant brand surface and primary action color.
- `#03045E` — navy (72 uses). Used for headings, emphasis, deepest contrast.
- `#006AA3` — mid blue (54 uses). Secondary tier; hover/active states.
- `#0099B8` — cyan-teal accent (26 uses). Used for highlights and chips.
- `#A5E6F3` — pale cyan (20 uses). Soft backgrounds.
- `#7C3AED` — violet (23 uses). AI/tutor features.
- `#D97706` — amber (20 uses). Warnings/highlights.
- `#059669` — emerald (20 uses). Success / positive.
- `#DC2626` — red (11 uses). Destructive / error.

**Neutrals (Tailwind):** `gray-900` body text, `gray-400`/`gray-500` secondary text, `gray-100`/`gray-200` borders, `gray-50` subtle backgrounds.

**Strategy**: Restrained-with-committed-blue. The blue isn't an accent — it carries 30%+ of interactive surface. Neutrals stay quiet. Status colors (red/green/amber) are reserved for state, never decoration.

**Mobile rule**: do not introduce new hex values. Drawers, hamburger glyphs, mobile-only chrome reuse the existing palette. Backdrop overlay should be `bg-gray-900/40` or `bg-[#03045E]/30` — pulled from the existing dark navy, not a fresh black.

---

## Typography

Inter from Google Fonts (weights 400–900, all loaded). Forced globally on all elements in `index.css`.

**Weight personality**: deliberately heavy. `font-semibold` (281 uses) and `font-bold` (149) dominate; `font-normal` is nearly absent (2 uses). UI text leans into its weight as a hierarchy signal. **Preserve this** — don't introduce `font-normal` on mobile to make things feel lighter.

**Type ramp (in use, by frequency):**
- Body: `text-sm` (14px) is the canonical body size — 274 uses.
- Meta/labels: `text-xs` (12px) — 229 uses.
- Sub-meta: `text-[11px]`, `text-[10px]` — used heavily for badges, timestamps, tags. These are the touch-target offenders when they're interactive.
- Page titles: `text-3xl` (30px) — 23 uses. `text-2xl` (24px) — 15 uses.
- Marketing/hero: `text-4xl` / `text-5xl` — landing page only.
- Bespoke sizes: `text-[22px]`, `text-[17px]`, `text-[15px]` — appear in the note editor's heading hierarchy. Tuned, not arbitrary; preserve them.

**Mobile rule**: never drop body below `text-sm` (14px). Compressing already-tiny `text-[10px]`/`text-[11px]` further is not the answer — those need padding/`min-h-[44px]` wrapping when interactive, not size cuts. Page titles can stay at `text-2xl md:text-3xl` to save vertical space.

**Line length**: not currently capped. The note editor's prose needs `max-w-prose` (~65ch) on mobile, per impeccable's typography law.

---

## Radius rhythm

Discrete steps, no smooth scale:

- `rounded-lg` (8px) — 195 uses. **Default** for buttons, inputs, list items, cards.
- `rounded-full` — 120 uses. Avatars, badges, pill buttons.
- `rounded-xl` (12px) — 93 uses. Mid-tier cards, prominent buttons.
- `rounded-2xl` (16px) — 75 uses. Large cards, modals, hero panels.
- `rounded-3xl` — 5 uses (negligible).

**Mobile rule**: drawers and bottom sheets use `rounded-2xl` on exposed corners (matches the modal vocabulary). Hamburger icon container uses `rounded-lg`. Cards in the table→card view use `rounded-xl` (matches existing list-item card scale, larger than buttons but smaller than modals).

---

## Spacing rhythm

Tight, product-UI-dense. Tailwind 4px grid; the app lives in the small end of the scale:

- Most common: `gap-2` (8px), `gap-1` (4px), `gap-3` (12px), `gap-4` (16px).
- Element padding: `px-3 py-2` (12/8) and `px-4 py-2` are the canonical button/input fits.
- Container padding: `p-4` (32 uses) → `p-5` (27) → `p-6` (20) → `p-8` (20). `p-8` is the page-shell padding and the main offender on mobile.

**Mobile ramp**: `p-4 md:p-8` for page shells (already used in `class-detail-page.tsx` — extend everywhere). Inner card padding stays as-is (`p-4`/`p-5` already fit 375px fine). Gaps stay; the rhythm is already dense enough not to need compression.

---

## Motion vocabulary

A single, consistent personality: **snappy out, no bounce**.

- **Easing**: `cubic-bezier(0.16, 1, 0.3, 1)` (ease-out-expo) is used for `reveal` and `dropdown-menu` in `index.css`. Tailwind `transition-colors` and `transition-all` dominate component-level transitions.
- **Durations**: `duration-150` (button hover/state) and `duration-200` (card hover lift) are the in-use values. Reveals are 1.1s (one-time entrance), dropdowns 0.18s.
- **Existing micro-interactions**: `.card-hover` lifts `-6px` and scales `1.03` on hover. `.btn-pulse` runs a 2s `pulse-ring` infinite. `.dropdown-menu` slides down from `translateY(-10px) scale(0.98)`.

**Mobile rule**: drawer slide uses `transition-transform duration-200 ease-out` with the same expo curve where possible (`cubic-bezier(0.16, 1, 0.3, 1)`). **No new bounce, elastic, or spring.** Backdrop fade uses `transition-opacity duration-150`. Avoid animating `width` / `height` for drawer reveal — use `translate-x` (per impeccable's "don't animate layout properties").

---

## Tone

Concrete, terse, product-noun-led. Page titles use sentence case ("Dashboard", "Mark Assignments"). No marketing voice in the protected app. Mobile UI copy (drawer trigger labels, etc.) must match: short, no exclamation, no friendliness padding.

---

## Anti-patterns to avoid on mobile

Anchored in impeccable's absolute bans + the identity above:

- No side-stripe colored borders on cards (no `border-l-4`).
- No gradient text or glassmorphism for drawer/overlay chrome.
- No "modal as first thought" — drawers are the chosen pattern; do not bolt extra modals onto the mobile flow.
- No new hex colors, no new easing curves, no new radius values.
- No `font-normal` body text — preserve the semibold-default personality.
- No card grids of identical icon+heading+text tiles (Dashboard already verges on this; do not make it worse on mobile).

---

## Caveats

1. **Source is static code, not rendered pixels.** Color blending, contrast, and actual motion feel weren't sampled from a live browser. If something looks off when you spot-check on hardware, that's the gap.
2. **`max-w-prose` is a proposal, not extracted** — the app currently doesn't cap line length. It's an impeccable law worth adopting; flag it as a deliberate addition, not a restoration.
3. The dominance of `gray-*` neutrals means the brand "blue" is doing more identity work than a typical SaaS. Be careful with mobile chrome that defaults to gray (status bars, drawers) — let blue lead where the desktop would.
