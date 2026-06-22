#!/usr/bin/env node
/*
 * Icon render test for SPOTTED (icon-hunt.html).
 *
 * Why this exists: icons are color-templated by substituting the `="C"`
 * placeholder, and it is easy to ship an icon that LOOKS fine in source yet
 * paints a blank tile — e.g. a path whose only valid token is a leading
 * moveto, a color slot the substitution misses, or a malformed arc whose fill
 * collapses to zero area (this last one is exactly how the `moon` icon broke).
 *
 * Detection is pixel-based on purpose. An earlier version used getBBox(), which
 * reports a path's geometry *bounds* even when it fills *nothing* — so it
 * happily passed the blank moon. This version rasterises each icon to a canvas
 * and counts actually-painted pixels, which is the real "does it show up" test.
 *
 * It does not duplicate game code: it extracts the real ICONS, COLORS and
 * iconSVG() out of icon-hunt.html, so the test always matches what ships and
 * the game stays a single self-contained file.
 *
 * Run:  node tests/render-icons.mjs
 * Exit: 0 = every icon paints for every color, 1 = blank icon found (or setup error).
 * Side effect: writes tests/.harness.html (openable in a browser to eyeball the grid).
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const GAME = join(__dirname, '..', 'icon-hunt.html');
const HARNESS = join(__dirname, '.harness.html');
const SIZE = 64;        // px the icon is rasterised at
const MIN_PX = 20;      // painted pixels below this = effectively blank

const CHROME_CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
];

function fail(m) { console.error(`\n✖ ${m}\n`); process.exit(1); }
function extract(src, label, re) {
  const m = src.match(re);
  if (!m) fail(`Could not extract ${label} from icon-hunt.html — did its structure change?`);
  return m[0];
}

const html = readFileSync(GAME, 'utf8');
const ICONS   = extract(html, 'ICONS',  /const ICONS = \{[\s\S]*?\n\};/);
const COLORS  = extract(html, 'COLORS', /const COLORS = \[[\s\S]*?\n\];/);
const ICONSVG = extract(html, 'iconSVG', /function iconSVG\([\s\S]*?\n\}/);

const harness = `<!doctype html><html><head><meta charset="utf-8"></head><body><script>
${ICONS}
${COLORS}
${ICONSVG}
const SIZE=${SIZE};
// Rasterise one icon SVG and count painted (non-transparent) pixels.
function paintedPixels(svgString){
  return new Promise(resolve=>{
    // Standalone SVG images need xmlns and concrete pixel dimensions.
    const svg = svgString
      .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
      .replace('width="100%" height="100%"', 'width="'+SIZE+'" height="'+SIZE+'"');
    const img = new Image();
    img.onload = ()=>{
      const c = document.createElement('canvas'); c.width = SIZE; c.height = SIZE;
      const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, SIZE, SIZE);
      let n = 0; const d = ctx.getImageData(0,0,SIZE,SIZE).data;
      for (let i=3;i<d.length;i+=4) if (d[i] > 10) n++;
      resolve(n);
    };
    img.onerror = ()=>resolve(-1); // -1 = SVG failed to parse at all
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}
(async ()=>{
  const results = [];
  for (const name of Object.keys(ICONS))
    for (const col of COLORS)
      results.push({ name, color: col.n, px: await paintedPixels(iconSVG(name, col.v, 0)) });
  document.body.setAttribute('data-result', btoa(JSON.stringify(results)));
  document.title = 'DONE';
})();
</script></body></html>`;

writeFileSync(HARNESS, harness);

const chrome = CHROME_CANDIDATES.find(p => existsSync(p));
if (!chrome) fail('No Chrome/Chromium found. Install Chrome or open tests/.harness.html manually.');

const args = ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  '--virtual-time-budget=15000', '--dump-dom', `file://${HARNESS}`];

execFile(chrome, args, { maxBuffer: 64 * 1024 * 1024 }, (err, stdout) => {
  const m = stdout.match(/data-result="([A-Za-z0-9+/=]+)"/);
  if (!m) fail('Render harness produced no result. Open tests/.harness.html in a browser to debug.');
  const results = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8'));
  const icons = [...new Set(results.map(r => r.name))];

  const blank = results.filter(r => r.px < MIN_PX);
  const brokenIcons = [...new Set(blank.map(r => r.name))];

  console.log(`Rasterised ${icons.length} icons x ${results.length / icons.length} colors = ${results.length} combinations (${SIZE}x${SIZE}px each).`);

  if (blank.length) {
    console.error(`\n✖ FAIL — ${brokenIcons.length} icon(s) paint blank:\n`);
    for (const name of brokenIcons) {
      const cols = blank.filter(b => b.name === name).map(b => `${b.color}(${b.px}px)`);
      console.error(`  • ${name}: ${cols.join(', ')}`);
    }
    console.error(`\n(painted-pixel count; <${MIN_PX} means nothing visible)\n`);
    process.exit(1);
  }

  console.log(`\n✓ PASS — every icon paints for every color (faintest: ${Math.min(...results.map(r=>r.px))}px).\n`);
  process.exit(0);
});
