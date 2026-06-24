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

## TESTFLIGHT

Let me check what's actually set up in the project first — the path to TestFlight depends a lot on whether Capacitor and an iOS project already exist.Good — Capacitor 8 and an `ios/` project already exist. Let me read the config and iOS project details so the steps are exact.Everything's already wired for this — Capacitor 8, an `ios/` project, bundle id `cc.sdir.spotted.app`, version 1.0 (build 1). What's missing is Apple-side setup and code signing. Here's the path.

**Prerequisites (one-time)**

- An **Apple Developer Program** membership ($99/yr) on your Apple ID — TestFlight requires it; a free account won't do.
- **Xcode** signed in with that Apple ID (Xcode → Settings → Accounts).
- In **App Store Connect** (appstoreconnect.apple.com), create a new app record using the exact bundle id `cc.sdir.spotted.app`. (If the App ID isn't registered yet, Xcode's automatic signing will offer to create it, or do it under Certificates, Identifiers & Profiles.)

**Each build → TestFlight**

1. Build the web app and push it into the native project:
   ```bash
   npm run build
   npx cap sync ios
   npx cap open ios
   ```
   `sync` copies `dist/icon-hunt/browser` into the iOS app and refreshes native deps; `open` launches Xcode.
2. In Xcode, select the **App** target → **Signing & Capabilities** → check **Automatically manage signing** and pick your **Team**. (Right now no team is set in the project — this is the step that fixes that.)
3. Set the run destination at the top to **Any iOS Device (arm64)** — not a simulator. Archiving is disabled while a simulator is selected.
4. **Product → Archive**. When it finishes, the Organizer opens.
5. **Distribute App → App Store Connect → Upload**. Xcode validates and uploads.
6. Back in App Store Connect → your app → **TestFlight** tab. After processing (a few minutes), add testers:
   - **Internal testers** (your own team, up to 100) — available almost immediately, no review.
   - **External testers** (up to 10,000, via a public or email link) — needs a quick Beta App Review first.

**Two gotchas worth heading off**

- Each upload needs a **higher build number**. Bump `CURRENT_PROJECT_VERSION` (the build, currently `1`) in Xcode before re-archiving; reusing a number gets rejected.
- A complete **app icon set** is required or the upload can fail validation. Worth confirming `ios/App/App/Assets.xcassets/AppIcon.appiconset` is filled in before your first archive.

I can't touch your Apple account, but I can smooth the repo side. Want me to:

- add an `npm run ios` script that runs build + `cap sync` + `cap open` in one go,
- check/set up the **app icon set** so the first archive doesn't bounce, or
- wire the signing **Team ID** and an auto-incrementing build number into the project config?
