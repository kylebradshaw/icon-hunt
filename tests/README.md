# Tests

Render tests for `icon-hunt.html`. They guard against the recurring failure mode
where an icon **looks** fine in source but **paints a blank tile** in the game.

There's no build step and no dependencies — just Node (built-ins only) plus a
local Chrome/Chromium, which the tests drive in headless mode. The tests never
modify the game; they extract the real `ICONS` / `COLORS` / `iconSVG` from
`icon-hunt.html` (or boot the real page) so they always match what ships.

## Run

```bash
node tests/render-icons.mjs   # unit: every icon × every color paints something
node tests/render-board.mjs   # integration: boots the real game, scans every live board cell
```

Each exits `0` on pass, `1` on failure (and prints the offending icon /
color / rotation). Run both before shipping a change to icons or colors.

## How they detect "blank"

Detection is **pixel-based**: each icon is rasterised to a canvas and its
painted (non-transparent) pixels are counted. Anything under ~20px is treated as
blank.

This is deliberate. An earlier version used `getBBox()`, which reports a path's
geometry *bounds* even when it fills *nothing* — so it passed a moon icon whose
malformed arc collapsed to zero fill area. Pixel counting is the real
"does it show up on screen" check.

## Why icons go blank (the two traps)

1. **`C` is the color placeholder _and_ an SVG path command.** `iconSVG` only
   substitutes the quoted attribute form `="C"` for this reason; writing a color
   slot any other way, or relying on a bare `C`, breaks. Cubic-Bézier `C`
   commands in path data are safe.
2. **Malformed arcs fill nothing.** An `a`/`A` arc whose radius can't span its
   endpoints (or whose flags are mis-packed) can render zero area. Verify new
   arc-based icons visually.

## Artifacts

`tests/.harness.html` and `tests/.game-harness.html` are generated on each run
(useful to open in a browser to eyeball the grid). They're disposable.
