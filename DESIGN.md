# SmartDood — Operate UI

## Mode

**Operate** — task-first control surfaces for daily use: log in, turn the heater on/off, manage schedules. Not marketing chrome.

## Visual direction

- **Canvas:** deep slate (`--color-bg`) — calm, night/kitchen-adjacent.
- **Accent:** warm copper and ember (`--color-accent`, `--color-ember`) — hot water without neon or purple.
- **Typography:** IBM Plex Sans + IBM Plex Sans Hebrew. Dense but readable; no serif display faces.
- **Restraint:** flat surfaces, thin borders, one hero control per screen. No glow stacks or glassmorphism.

## Information hierarchy

1. **Home:** giant power toggle for the selected device (primary job).
2. **Device list:** secondary — select device, quick toggle on card.
3. **Schedules:** explicit **מחיקה** per row + enable switch (fixes official swipe-only delete).

## RTL & copy

- `lang="he"` / `dir="rtl"` on document.
- UI strings in Hebrew; code identifiers in English.
- Navigation: בית · תזמונים.

## Layout

- Mobile-first column, max ~32rem content width.
- `AppShell`: brand strip, user + “החלף חשבון”, tab nav, page body.
- Single site labeled **הבית** when the cloud stores placeholder `default` names (no useless dropdown).

## Auth

- One SMS login writes a shared house session (`/api/house-session` → `data/house-session.json`).
- Every device on this server boots into that session — no per-device SMS.

## Tokens

See `src/styles/tokens.css` for the full palette and spacing scale.