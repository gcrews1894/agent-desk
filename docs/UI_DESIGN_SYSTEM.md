# Agent Desk — UI & Design System

Handoff doc for the frontend. Stack target: **Next.js (App Router) + TypeScript + Tailwind + shadcn/ui**. Dark-only.

If you've already scaffolded with different choices, prefer to keep your structure and only **course-correct the design tokens, component primitives, and screen layouts** below.

---

## 1. Direction

- **Personality:** dark + techy, control-room cockpit. Information density over whitespace. The dashboard should feel like a live system, not a marketing page.
- **Core mood words:** observable, dense, monospaced, calm, accent-as-signal.
- **Hero surface:** the live activity feed. Everything else supports it.

---

## 2. Color tokens

Single dark theme. No light mode. Define as CSS variables in `app/globals.css` and consume via Tailwind's `bg-bg-1`, `text-fg`, etc. (extend `tailwind.config.ts`).

```css
:root {
  /* surfaces */
  --bg-0: #07090c;   /* page */
  --bg-1: #0c1015;   /* sidebar / column wells */
  --bg-2: #11161d;   /* cards */
  --bg-3: #161c25;   /* hover, inputs in dialogs */

  /* lines */
  --line:    #1d2531;
  --line-2:  #283142;

  /* foregrounds */
  --fg:       #e7eef6;
  --fg-dim:   #aab4c2;
  --fg-mute:  #6b7686;
  --fg-faint: #4a5360;

  /* accent (single, swappable) */
  --accent:      #f59e0b;             /* amber 500 — bold direction */
  --accent-soft: rgba(245,158,11,.14);
  --accent-line: rgba(245,158,11,.32);

  /* status (use sparingly, only for status meaning) */
  --running: #10b981;  /* emerald */
  --review:  #a78bfa;  /* violet */
  --warn:    #f59e0b;  /* amber */
  --danger:  #ef4444;  /* red */
  --info:    #38bdf8;  /* sky */

  /* radii / shadows */
  --radius: 8px;
  --radius-lg: 12px;
  --shadow-card: 0 1px 0 rgba(255,255,255,.02), 0 8px 24px -12px rgba(0,0,0,.6);
}
```

**Rules:**
- Accent is a **signal color** (live, primary CTA, active nav, focus ring). Don't use it for decorative fills.
- Status colors are reserved for the `<Status>` component and matching dots. Don't reuse them as accents.
- Per-agent identity colors come from a fixed palette stored on the agent row (`agents.color`). They tint avatars, not chrome.

---

## 3. Typography

Two typefaces, both Google Fonts:

- **`IBM Plex Sans`** — UI (300 / 400 / 500 / 600 / 700)
- **`IBM Plex Mono`** — IDs, timestamps, log lines, cron expressions, model names, key names

```css
--font-sans: "IBM Plex Sans", ui-sans-serif, system-ui, sans-serif;
--font-mono: "IBM Plex Mono", ui-monospace, "SF Mono", Menlo, monospace;
```

Use `font-feature-settings: "tnum" 1` on monospaced numerics so columns of numbers line up.

**Scale (px / line-height):**

| Use                | Size | Weight | Notes |
|--------------------|------|--------|-------|
| Hero stat number   | 36–52 / 1 | 600–700 | Bold variant nudges to 52. `letter-spacing: -.03em` |
| Page title         | 18 / 1.3  | 600 | `letter-spacing: -.01em` |
| Card title         | 14–15 / 1.3 | 600 | |
| Body               | 13 / 1.5  | 400 | Default UI text |
| Small body         | 12 / 1.45 | 400 | Card metadata |
| Label (uppercase)  | 11 / 1    | 500 | `letter-spacing: .08em`, `--fg-mute` |
| Mono body          | 12 / 1.5  | 400 | Logs, IDs |
| Mono caption       | 10–11 / 1 | 400 | Timestamps, badge counts |

---

## 4. Spacing, radii, density

- 4-pt grid. Card padding `14px` (compact) / `16px` (rich).
- Card radius `12px`. Inputs / buttons `6px`. Avatars `999px`.
- Density is a user-level toggle (`compact` | `rich`) — affects kanban card padding and stat row height. Persist in user prefs.

---

## 5. Iconography

**Lucide React** (already used by shadcn). Default 16px stroke 1.6. Inline-SVG only — no emoji, no custom illustrations. If you need an integration mark (GitHub / Slack / Google Calendar), use the brand SVG file under `public/integrations/`.

---

## 6. Component primitives (shadcn-based)

Install with `npx shadcn@latest add <name>`.

Required: `button`, `card`, `badge`, `avatar`, `input`, `textarea`, `tabs`, `dialog`, `sheet` (for drawers), `dropdown-menu`, `select`, `switch`, `tooltip`, `scroll-area`, `progress`, `separator`, `command` (for ⌘K).

**Custom on top of shadcn (`components/ui/`):**

- **`<Status kind>`** — pill: `running | idle | blocked | error | queued | review | done`. Colored dot + uppercase mono label. `running` gets a `box-shadow` glow.
- **`<PluginChip kind size>`** — 18–22px tile with the plugin's brand icon. `kind: github | gcal | slack | fs | web | linear | notion | gmail`.
- **`<Sparkline values width height>`** — SVG line + faint area fill. No axes, no legend. Always uses `--accent`.
- **`<LogLine ts agent level msg tool>`** — single mono row. Levels colored: `info` neutral, `tool` sky, `warn` amber, `error` red.
- **`<Avatar name color size ring>`** — circular gradient based on the agent's color (`linear-gradient(135deg, color, shade(color,-22%))`), 2-letter initials, optional accent ring when the agent is running.
- **`<Stat label value sub>`** — label + large number + sub. The hero stat card on the dashboard.
- **`<PanelHead title sub action accent>`** — card header. `accent` adds a pulse-dot for live panels.

---

## 7. Buttons

Three variants, two sizes.

- **Primary** — solid `--accent` background, near-black text. Use once per surface, for the main action.
- **Default** — `--bg-3` background, `--line-2` border, `--fg` text. Everything else.
- **Ghost** — transparent until hover. Toolbar / row-level controls.

Sizes: `sm` (26px) and default (32px). Icon-only buttons square at the same height.

---

## 8. Live signal language

Anything streaming has a **pulse dot** — 6×6 circle, `--accent`, 1.8s pulse-ring keyframe. Reserve it for actually-live data, not for decoration. Pair with a small uppercase mono `LIVE` label when the surface is large (stat card, activity panel).

When realtime drops, swap the dot for `var(--warn)` and append `· stale 12s ago`. Don't silently freeze.

---

## 9. Layout

```
┌──────────┬────────────────────────────────────────────┐
│ Sidebar  │ Topbar (52px)                              │
│ 220px    ├────────────────────────────────────────────┤
│ (or 56)  │ Screen content (overflow auto)             │
│          │                                            │
└──────────┴────────────────────────────────────────────┘
```

- **Sidebar** is collapsible (220 ↔ 56). Persist preference per user. Active nav item gets `--bg-3` fill + `--line-2` border + accent-colored icon.
- **Topbar** holds breadcrumb, ⌘K search, a `realtime` status pill, refresh, and the primary CTA for the current screen.
- **Right-side overlays:** `<Sheet>` from shadcn — used for the **task detail drawer** (560px) and **agent chat** (540px). They stack: opening chat from a task drawer pushes the drawer behind a dimmed backdrop; closing chat returns to the drawer.

---

## 10. Screens (route → purpose)

| Route                  | File                                | Purpose                                    |
|------------------------|-------------------------------------|--------------------------------------------|
| `/`                    | `app/(app)/page.tsx`                | Dashboard — stats, live feed, roster, upcoming runs, kanban preview |
| `/tasks`               | `app/(app)/tasks/page.tsx`          | Full kanban — columns: Backlog → In Progress → Review → Done |
| `/tasks/[id]`          | parallel route → `<Sheet>`          | Task detail drawer (open over any screen)  |
| `/agents`              | `app/(app)/agents/page.tsx`         | Agent gallery + create agent dialog        |
| `/agents/[id]`         | parallel route → `<Sheet>`          | Agent chat                                  |
| `/activity`            | `app/(app)/activity/page.tsx`       | Full streaming log table                   |
| `/schedules`           | `app/(app)/schedules/page.tsx`      | Cron job table                              |
| `/plugins`             | `app/(app)/plugins/page.tsx`        | Plugin grid (connected + available)        |
| `/settings`            | `app/(app)/settings/page.tsx`       | Supabase config, runtime toggles, account  |
| `/auth/callback`       | `app/auth/callback/route.ts`        | Magic-link handler                         |

Use **Next.js parallel routes + intercepting routes** for the task drawer and agent chat — clicking a kanban card should `router.push('/tasks/T-149')`, render the drawer over the kanban without unmounting it, and remain deep-linkable.

---

## 11. Kanban card anatomy (rich density)

```
┌─ T-149 ──────────────── [high] ⋯
│ Review PR #3421 — fix realtime channel reconnect
│
│ ████████████░░░░░░  64%
│
│ › running tests on commit a8f12c9
│
│ 🟧 Nova                          [gh]
│ updated now
└──────────────────────────────────
```

- ID + priority chip on top row
- Title (max 2 lines, then ellipsis)
- Progress bar shown only when `progress > 0 && progress < 100`
- "Last log line" — boxed mono one-liner with leading `›`
- Footer: assignee avatar+name on left, plugin chips on right
- Subtle accent rail (2px) on the left edge in bold variant

Click → navigate to `/tasks/[id]`, which renders the drawer.

---

## 12. Empty / loading / error patterns

- **Empty state:** dashed-border tile with a 1-line monospace explanation and a single primary action. Never use illustrations.
- **Loading:** skeleton blocks with the card chrome already in place — no spinners except in buttons.
- **Error:** inline banner inside the card, `--danger` left border 2px, retry button on the right. Don't hijack the whole page.

---

## 13. Motion

Subtle. Only animate what changes meaningfully.

- New log line: fade-in + 1px translate, 180ms. No scrolljacking — auto-scroll only if the user is already near the bottom.
- Drawer open: 220ms ease-out slide from right, backdrop blur fades.
- Status changes: brief 600ms accent flash on the card border.
- Sparklines: redraw with `requestAnimationFrame` on data tick; don't morph numbers, just swap.

---

## 14. Accessibility

- Maintain ≥ 4.5:1 contrast for body text against `--bg-2` (`--fg` and `--fg-dim` both pass).
- All interactive elements: visible focus ring `0 0 0 3px var(--accent-soft)`.
- Live regions: the activity feed should be `aria-live="polite"` so screen readers can hear new events without being flooded — throttle announcements to one per ~3s.
- Keyboard: ⌘K opens command palette; J/K navigate kanban cards; Esc closes drawers.

---

## 15. Reference prototype

A fully-styled prototype lives at `Agent Desk.html` in this repo. Use it as the visual reference. Component breakdown:

- `src/icons.jsx` — lucide-style icon set (port to `lucide-react` directly)
- `src/ui.jsx` — primitives (`Avatar`, `Sparkline`, `Status`, `LogLine`, etc.)
- `src/screens.jsx` — every screen in one file
- `src/overlays.jsx` — task drawer + agent chat
- `src/app.jsx` — shell + sidebar + topbar + state

When in doubt about spacing, color, or copy tone, match the prototype.

---

## 16. What we deliberately did NOT add (don't add these without asking)

- Light mode
- Per-page hero illustrations
- Avatar uploads (we use generated initials + color)
- Charts beyond sparklines (no full charting library yet)
- Notification center (toast on action is enough for v0.1)
- Multi-user / team UI
