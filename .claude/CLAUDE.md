# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

**SPOTTED** — a kid-friendly road-trip "find the matching icon in a grid" game, built as an
**Angular 21** application (standalone components, signals, zoneless change detection). It was
originally a single self-contained `icon-hunt.html`; that file is now archived at
`legacy/icon-hunt.html` as the canonical source of the icon path data, and the live app lives under
`src/`.

## Running

```bash
npm install
npm start            # ng serve → http://localhost:4200
npm run build        # production build → dist/
```

There is a real build now (Angular CLI / Vite). Edit files under `src/` and the dev server reloads.

## Architecture

The defining choice: **all game rules are framework-agnostic TypeScript** in `src/app/core/` (no
Angular, no DOM), so they are unit-testable directly under Vitest with a seeded RNG. A thin
signal-based store projects that state into the UI, and small standalone components render it.

- `src/app/core/`
  - `icons.ts` — `ICONS` map + `NAMES` + `TWEAKS` + `LABELS`. The ~36-icon set is sourced from the
    **Phosphor** set ("fill" weight only, MIT; `@phosphor-icons/core` is a devDependency that
    supplies the raw SVGs) and curated for a kids' theme (nature/animals/weather/space/treats/toys —
    no office/work glyphs). Each entry is the glyph's `<path>` on a `0 0 256 256` viewBox with
    `fill="currentColor"` swapped for the colour slot. **Icon rendering is colour-templated:** the
    colour slot is the quoted attribute value `"C"` (`fill="C"`). A few game keys map to the nearest
    glyph: `bolt`→lightning, `gem`→diamond, `tree`→tree-evergreen, `paw`→paw-print,
    `plane`→paper-plane-tilt. `TWEAKS[name]` is each icon's fixed "house style" transform
    (flip/skew/tilt, centred on the viewBox) so the set reads as its own playful thing, not stock
    Phosphor — fixed per icon so shapes stay matchable. `LABELS`/`iconLabel()` give kid-facing names
    for keys that don't read well alone (e.g. `icecream`→"ice cream"). The larger set is what keeps
    each new game visually varied.
  - `icon-svg.ts` — `iconSVG(name, color, rot)` does `.replace(/="C"/g, '="'+color+'"')`, wraps the
    paths in `<g transform="${TWEAKS[name]}">` (the house-style tweak, in SVG user space) and applies
    the per-cell `rot` noise as a CSS transform on the root `<svg>` so the two compose without
    interfering. The substitution is deliberately scoped to `="C"` (not any bare `C`) because
    uppercase `C` is also the SVG cubic-Bézier path command — replacing every `C` would corrupt path
    data and paint blank. **Second trap:** a malformed arc (`a`/`A`) whose radius can't span its
    endpoints can render *zero fill area* — blank even though the path "parses" (this is how `moon`
    once broke). Verify new arc-based icons visually and run the render tests.
  - `colors.ts` — `COLORS` (`n` = display name, `v` = hex). `modes.ts` — `MODES` (easy/go/wild) +
    `WORDS`.
  - `rng.ts` — injectable `Rng` (defaults to `Math.random`); `rand`/`ri` take an `Rng` so tests are
    deterministic (`mulberry32` seeded PRNG provided for tests).
  - `board.ts` — `newTarget`, `buildBoard` (pure: returns the cell pool), `pickReplacement`.
  - `engine.ts` — pure `resolveTap` (HIT/MISS resolution, scoring, queue advance) and `checkWin`.
- `src/app/game.store.ts` — `@Injectable` **signal store**. Holds a private mutable `GameState` that
  the pure engine operates on, and mirrors it into signals (`cells`, `targets`, `score`, `combo`,
  `time`, …) plus `computed` HUD values. **Gotcha:** computeds must derive from *signals*
  (`modeName()`, `time()`), never from the plain `state` field, or they won't recompute reactively.
- `src/app/components/` — standalone OnPush components: `masthead` (inline in `app.html`), `hud`,
  `targets`, `board`, `icon`, `overlay` (menu + end card), `float-layer`. `IconComponent` renders
  the templated SVG via `DomSanitizer.bypassSecurityTrustHtml` (safe: content is from the fixed
  `ICONS` map with a controlled colour/rotation) so the `transform:rotate` style survives.
- `src/styles.scss` — the ported Claymorphism theme (bright candy palette, chunky rounded panels,
  `:root` variables). Honours `prefers-reduced-motion` since reading a screen in a moving car can
  cause nausea. Icons are sized by targeting `app-icon` per context. **Styles are authored in SCSS**
  (global `styles.scss` + component `styleUrl`/inline `styles:`, with `inlineStyleLanguage: scss`)
  and compiled to CSS by the Angular build; runtime theming still uses CSS custom properties (`var()`),
  not Sass variables.

### Game rules (unchanged from the original)

- **A target's identity is `name + color.n`** (the `key` field). The same shape in a different colour
  is a different target; matching is exact on `key`. Board cells carry their winning key in
  `cell.target` (and the DOM `data-target` attribute, used by e2e); a tap is a HIT only if some active
  target's `key` equals the cell's `target`. **Rotation is purely visual noise and never matches.**
- **Board generation** (`buildBoard`): the required target cells plus decoys/fillers (`cfg.decoyTilt`
  probability — wrong colour/right shape, right colour/wrong shape, or rotated), then shuffled.
- **The queue mechanic** (`pickReplacement`): targets aren't a fixed list. When a target is fully
  found, scan the board for an un-found icon group (`name+color.n`) with ≥2 remaining cells, promote
  it into a new target, and mark those cells live. If none qualifies, drop the target. Win when the
  queue empties / all targeted cells are done (`checkWin`).
- **Modes**: easy/go/wild configure grid, clock, target count, `addRange`, `decoyTilt`. **Easy is
  `zen`** (no clock) so a carsick kid can stop any time — guard all time logic with `if (!cfg.zen)`.
- **Scoring/feedback**: points are `10 * combo`; a HIT bumps combo and adds time, a MISS resets combo
  and subtracts 2s (gentle for kids). The store spawns a rising word + `+pts` float on a hit, `oops!`
  on a miss.

## Conventions

- Keep game logic in `src/app/core/` framework-agnostic and pure so it stays unit-testable; the
  Angular store/components should be a thin reactive shell over it.
- To add an icon, add an entry to `ICONS` using `"C"` for every colour slot. To add a colour, add to
  `COLORS`. New icons/colours are automatically eligible as targets and decoys.
- After changing any icon or colour, run the render tests — blank-tile bugs are easy to introduce and
  hard to spot by eye.

## Testing

Two runners. **Vitest** owns unit + render; **Playwright** owns e2e.

```bash
npm test             # Vitest: both projects (unit + render)
npm run test:unit    # Node logic specs only
npm run test:render  # real-browser pixel specs only
npm run e2e          # Playwright e2e (boots the dev server on :4321)
```

- **unit** project (`*.unit.spec.ts`, Node env): deterministic logic via a seeded RNG — board
  invariants, matching, scoring, the queue mechanic, `checkWin`, and the `="C"` substitution trap.
- **render** project (`*.render.spec.ts`, Vitest **browser mode**, Playwright/Chromium provider):
  rasterise every icon × colour and every live board cell to a canvas and count painted pixels.
  Detection is **pixel-based**, not `getBBox` — a geometry check reports bounds even for a path that
  fills nothing, which is how the blank `moon` slipped through. To prove it still works, temporarily
  break an icon's arc and watch `npm run test:render` fail.
- **e2e** (`e2e/game.spec.ts`): menu → HIT → MISS → WIN → New game against the real app. Uses
  `data-testid`/`data-target`/`data-key` hooks; the dev server runs on a dedicated port (4321) to
  avoid colliding with other local servers on 4200.

First-time Playwright/browser-mode setup: `npx playwright install chromium`.
