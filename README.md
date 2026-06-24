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

## Capacitor (native iOS/Android)

The same web build is wrapped natively with [Capacitor](https://capacitorjs.com).
Config lives in `capacitor.config.ts` (app id `cc.sdir.spotted.app`, `webDir`
`dist/icon-hunt/browser`).

```bash
npm run build        # produce the web assets first
npx cap sync ios     # copy web assets into ios/ + update native deps
npx cap run ios      # build & run on a simulator or connected device
npx cap open ios     # open the Xcode project (ios/App)
```

Docs: [getting started](https://capacitorjs.com/docs/getting-started) ·
[workflow](https://capacitorjs.com/docs/basics/workflow) ·
[iOS](https://capacitorjs.com/docs/ios)

## TestFlight (testing on real devices)

TestFlight distributes a build to other people's iPhones/iPads without publishing to
the App Store. The native shell is already set up (Capacitor 8, an `ios/` project,
app id `cc.sdir.spotted.app`, and a signing team configured in Xcode), so what remains
is the Apple-side setup and archiving from Xcode.

### One-time setup

1. **Apple Developer Program** membership ($99/yr) on your Apple ID — TestFlight
   requires a paid account; a free Apple ID won't work.
2. Sign Xcode into that Apple ID: **Xcode → Settings → Accounts**.
3. In [**App Store Connect**](https://appstoreconnect.apple.com), create an app record
   using the exact bundle id **`cc.sdir.spotted.app`**. If the App ID isn't registered
   yet, Xcode's automatic signing will offer to create it (or add it under Certificates,
   Identifiers & Profiles).

### Build → upload (repeat for every new build)

1. Rebuild the web app, sync it into the native project, and open Xcode:
   ```bash
   npm run build        # → dist/icon-hunt/browser (Capacitor's webDir)
   npx cap sync ios     # copy web assets + refresh native deps
   npx cap open ios     # open ios/App in Xcode
   ```
2. In Xcode, select the **App** target → **Signing & Capabilities**: confirm
   **Automatically manage signing** is on and your **Team** is selected.
3. Bump the **build number** (App target → General → Identity → Build, i.e.
   `CURRENT_PROJECT_VERSION`). Every upload needs a unique, higher build number —
   reusing one is rejected.
4. Set the run destination at the top to **Any iOS Device (arm64)** — archiving is
   disabled while a simulator is selected.
5. **Product → Archive**. When the Organizer opens, choose **Distribute App →
   App Store Connect → Upload**.
6. In App Store Connect → your app → **TestFlight**, wait a few minutes for the build
   to finish processing, then add testers:
   - **Internal testers** (your dev team, up to 100) — no review, available almost
     immediately. Best for testing on your own devices.
   - **External testers** (up to 10,000, via email or a public link) — requires a
     one-time Beta App Review per version.

   Testers install the free **TestFlight** app from the App Store and the build shows
   up there. Builds expire after 90 days; upload a fresh one when that happens.

### Gotchas

- **App icon required:** a complete icon set must be present or the upload fails
  validation — confirm `ios/App/App/Assets.xcassets/AppIcon.appiconset` has the
  1024×1024 icon before archiving.
- **No store release needed:** TestFlight is independent of publishing. You can keep
  uploading and testing builds indefinitely without ever submitting to the App Store.
- **Re-sync after web changes:** always `npm run build && npx cap sync ios` before
  archiving, or the native app ships stale web assets.
