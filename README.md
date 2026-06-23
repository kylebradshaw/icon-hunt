# SPOTTED — road-trip icon hunt

A kid-friendly "find the matching icon in a grid" game, built as an **Angular 21**
app (standalone components + signals, zoneless). Originally a single self-contained
`icon-hunt.html`; that file is preserved under [`legacy/`](legacy/icon-hunt.html) as
the canonical source of the icon path data.

The repo exists to test out a Capacitor (iOS + Android) flow on top of the web build.

## Run

```bash
npm install
npm start            # ng serve → http://localhost:4200
npm run build        # production build → dist/
```

## Test

```bash
npm test             # Vitest: unit (logic) + render (real-browser pixel) tests
npm run test:unit    # just the Node logic specs
npm run test:render  # just the browser-mode pixel specs (Playwright/Chromium provider)
npm run e2e          # Playwright end-to-end (boots the dev server on :4321)
```

- **Unit** (`src/app/core/**/*.unit.spec.ts`, Node): deterministic game-logic specs
  with a seeded RNG — board generation, matching, scoring, the queue mechanic, win.
- **Render** (`src/app/core/**/*.render.spec.ts`, real Chromium): rasterise every
  icon × colour and every live board cell to a canvas and count painted pixels. This
  catches the project's recurring bug — an icon that looks fine in source but paints a
  **blank tile** (a geometry check would miss it; see `src/app/core/icons.ts`).
- **E2E** (`e2e/game.spec.ts`, Playwright): menu → HIT → MISS → WIN → New game,
  driving the real app.

First-time Playwright setup: `npx playwright install chromium`.

## Architecture

See [`.claude/CLAUDE.md`](.claude/CLAUDE.md) for the full map. In short: the game rules
live as framework-agnostic TypeScript in `src/app/core/` (so they're unit-testable
without Angular), wrapped by a signal-based `GameStore`, rendered by small standalone
components (`masthead`/`hud`/`targets`/`board`/`icon`/`overlay`/`float-layer`).

## CAPACITOR

https://capacitorjs.com/docs/getting-started

https://capacitorjs.com/docs/basics/workflow

https://capacitorjs.com/docs/ios

`npx cap sync`

`npx cap run ios`
