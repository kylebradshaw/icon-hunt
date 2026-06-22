# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A single self-contained file, `icon-hunt.html`, implementing a browser game called **SPOTTED** — a "find the matching icon in a grid" hunt, themed as a kid-friendly road-trip game. HTML, CSS, and JavaScript all live inline in that one file. There is no build step, no dependencies, no package manager, and no git repository. There are render tests under `tests/` (Node + headless Chrome, no dependencies) — see Testing below.

## Running

Open `icon-hunt.html` directly in a browser (e.g. `open icon-hunt.html` on macOS). Edit the file and reload. There is nothing to install or compile.

## Architecture

Everything is in `icon-hunt.html`: `<style>` for the visual theme (kid-friendly Claymorphism — bright candy palette, chunky rounded panels, soft shadows; CSS variables in `:root`; honours `prefers-reduced-motion` since reading a screen in a moving car can cause nausea), markup for the masthead/HUD/board/overlay, and a single `<script>` with all game logic.

**Icon rendering is color-templated.** `ICONS` maps a name to an SVG path string in which the color slot is written as the quoted attribute value `"C"` (i.e. `fill="C"` / `stroke="C"`). `iconSVG(name, color, rot)` does `.replace(/="C"/g, '="'+color+'"')` to produce a real SVG. This is the core trick. The substitution is deliberately scoped to the quoted attribute value (not any bare `C`) because uppercase `C` is also the SVG path command for a cubic Bézier curve — replacing every `C` would corrupt path data and make those icons render blank. So write color slots as `fill="C"`/`stroke="C"`, and use of `C` curves in path data is safe. **Second SVG trap:** a malformed arc (`a`/`A`) whose radius can't span its endpoints, or whose flags are mis-packed, can render *zero fill area* — the icon shows up blank even though its path "parses." This is exactly how `moon` once broke. Verify new arc-based icons visually and run the render tests.

**A target's identity is `name + color.n`** (the `key` field). The same shape in a different color is a different target, and matching is exact on this key. Cells carry their winning key in `c.target` (and `dataset.target`); a tap is a HIT only if some active target's `key` equals the cell's `target`.

**Board generation** (`buildBoard`): builds a `pool` of cells = the required target cells plus decoys/fillers, then shuffles. Decoys (`cfg.decoyTilt` probability) are deliberate near-misses — wrong color/right shape, right color/wrong shape, or a randomly rotated icon. **Rotation is purely visual noise and never affects matching.**

**The queue mechanic** is the non-obvious part. Targets aren't a fixed list. When a target is fully found, `pickReplacement` scans the board for an un-found icon group (`name+color`) with ≥2 remaining cells, promotes it into a new target, and marks those cells' `target` keys live. If no group qualifies, the completed target is dropped from the queue. The game ends (win) when the queue empties / all targeted cells are done; this is what `checkWin` guards.

**State** lives in one global `state` object created by `start(modeName)`. `MODES` (easy/go/wild) configure grid size, clock, target count, time add/subtract range (`addRange`), `decoyTilt`, and a kid-facing `label`. Easy is a no-clock mode (`cfg.zen`) so a carsick kid can stop any time — it disables the clock and time penalties, so guard any time logic with `if(!state.cfg.zen)`. `tick()` runs on a 100ms interval; the same interval also samples `bestCombo`.

**Scoring/feedback:** points are `10 * combo`; a HIT increments combo and adds time, a MISS resets combo to 0 and subtracts 2s (kept gentle for kids). `floatText` spawns a rising celebratory word + `+pts` on a hit, or a soft `oops!` on a miss, at the tapped cell.

## Conventions

- Keep it a single file with everything inline — that's the whole point of the project.
- To add an icon, add an entry to `ICONS` using `C` for every color slot. To add a color, add to `COLORS` (`n` = display name, `v` = hex). New icons/colors are automatically eligible as targets and decoys.
- After changing any icon or color, run the render tests (below) — blank-tile bugs are easy to introduce and hard to spot by eye.

## Testing

`tests/` holds two dependency-free render tests (Node built-ins + headless Chrome) that catch the project's recurring bug: an icon that looks fine in source but paints a blank tile. They extract the real code from `icon-hunt.html` rather than duplicating it, so the single-file rule is preserved.

- `node tests/render-icons.mjs` — unit: every icon × every color paints something.
- `node tests/render-board.mjs` — integration: boots the real game and scans every live board cell across all modes.

Detection is **pixel-based** (rasterise, count painted pixels), not `getBBox` — a geometry check reports bounds even for a path that fills nothing, which is how the blank `moon` slipped through. See `tests/README.md`.
