/**
 * Icon render test (pixel-based) — the Vitest browser-mode translation of the
 * original `tests/render-icons.mjs`.
 *
 * Why it exists: icons are colour-templated by substituting `="C"`, and it is easy
 * to ship an icon that LOOKS fine in source yet paints a BLANK tile — a missed
 * colour slot, or a malformed arc whose fill collapses to zero area (exactly how
 * `moon` once broke). Detection is pixel-based on purpose: rasterise each icon to a
 * canvas and count actually-painted pixels. A geometry check (getBBox) reports
 * bounds even for a path that fills nothing, so it would pass a blank icon.
 */
import { describe, expect, it } from 'vitest';
import { COLORS } from './colors';
import { iconSVG } from './icon-svg';
import { NAMES } from './icons';

const SIZE = 64; // px the icon is rasterised at
const MIN_PX = 20; // painted pixels below this = effectively blank

/** Rasterise one icon SVG and count painted (non-transparent) pixels. */
function paintedPixels(svgString: string): Promise<number> {
  return new Promise((resolve) => {
    // Standalone SVG images need xmlns and concrete pixel dimensions.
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
    img.onerror = () => resolve(-1); // -1 = SVG failed to parse at all
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

describe('icon rendering — every icon paints for every colour', () => {
  for (const name of NAMES) {
    for (const col of COLORS) {
      it(`${name} / ${col.n} paints ≥ ${MIN_PX}px`, async () => {
        const px = await paintedPixels(iconSVG(name, col.v, 0));
        expect(px, `${name}/${col.n} painted ${px}px (<${MIN_PX} = blank)`).toBeGreaterThanOrEqual(
          MIN_PX,
        );
      });
    }
  }
});
