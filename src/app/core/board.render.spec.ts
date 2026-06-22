/**
 * Live-board render test (pixel-based) — the Vitest browser-mode translation of the
 * original `tests/render-board.mjs`.
 *
 * `icon-svg.render.spec.ts` proves `iconSVG()` can paint every icon. This goes
 * further: it builds many real boards across every mode (covering decoys, fillers
 * and rotated tiles) and checks that every placed cell actually paints something.
 * Same pixel-based detection, for the same reason — a blank tile is invisible even
 * though its path "parses".
 */
import { describe, expect, it } from 'vitest';
import { buildBoard, newTarget } from './board';
import { iconSVG } from './icon-svg';
import { MODES } from './modes';
import { ModeName, Target } from './models';

const SIZE = 64;
const MIN_PX = 20;
const ITER = 12; // rebuild each mode this many times for decoy/rotation coverage
const MODE_NAMES: ModeName[] = ['easy', 'go', 'wild'];

/** Rasterise one cell's icon SVG and count painted (non-transparent) pixels. */
function paintedPixels(svgString: string): Promise<number> {
  return new Promise((resolve) => {
    const svg = svgString
      .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
      .replace('width="100%" height="100%"', `width="${SIZE}" height="${SIZE}"`);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = SIZE;
      c.height = SIZE;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0, SIZE, SIZE);
      let n = 0;
      const d = ctx.getImageData(0, 0, SIZE, SIZE).data;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 10) n++;
      resolve(n);
    };
    img.onerror = () => resolve(-1);
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

describe('live board rendering — every board cell paints across all modes', () => {
  for (const mode of MODE_NAMES) {
    it(`${mode}: no blank cell across ${ITER} boards`, async () => {
      const cfg = MODES[mode];
      const blanks: string[] = [];
      for (let i = 0; i < ITER; i++) {
        const used = new Set<string>();
        const targets: Target[] = [];
        for (let t = 0; t < cfg.targets; t++) targets.push(newTarget(used));
        const cells = buildBoard(cfg, targets);
        for (const cell of cells) {
          const px = await paintedPixels(iconSVG(cell.name, cell.color.v, cell.rot));
          if (px < MIN_PX) blanks.push(`${cell.name}/${cell.color.n}/rot=${cell.rot} (${px}px)`);
        }
      }
      expect(blanks, `blank cells found: ${blanks.join(', ')}`).toEqual([]);
    });
  }
});
