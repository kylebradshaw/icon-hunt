#!/usr/bin/env node
/*
 * Live-board render test for SPOTTED (icon-hunt.html).
 *
 * render-icons.mjs proves iconSVG() can paint every icon. This test goes
 * further: it boots the REAL game in headless Chrome, builds many boards
 * across every mode (covering decoys, fillers and rotated tiles), and checks
 * that every cell actually placed on the board paints something. It reports the
 * exact name/color/rotation of any blank cell.
 *
 * Detection is pixel-based (rasterise each cell's SVG, count painted pixels) for
 * the same reason as render-icons.mjs: a geometry check like getBBox() reports
 * bounds even for a path that fills nothing, so it would miss a blank icon.
 *
 * It runs the unmodified game code: the runner only appends a reporter script,
 * it never edits the game logic, so the single-file game stays untouched.
 *
 * Run:  node tests/render-board.mjs
 * Exit: 0 = every board cell renders, 1 = at least one blank cell (or setup error).
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const GAME = join(__dirname, '..', 'icon-hunt.html');
const HARNESS = join(__dirname, '.game-harness.html');
const SIZE = 64;              // px each cell's icon is rasterised at
const MIN_PX = 20;            // painted pixels below this = effectively blank
const MODES = ['easy', 'go', 'wild'];
const ITERATIONS = 12;        // rebuild each mode this many times for decoy/rotation coverage

const CHROME_CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
];

function fail(m) { console.error(`\n✖ ${m}\n`); process.exit(1); }

const game = readFileSync(GAME, 'utf8');
if (!game.includes('</body>')) fail('icon-hunt.html has no </body> to inject the reporter before.');

const reporter = `
<script>
(async function(){
  const MODES=${JSON.stringify(MODES)}, ITER=${ITERATIONS}, MIN=${MIN_PX}, SIZE=${SIZE};
  const bad=[]; let scanned=0;
  function paintedPixels(svg){
    return new Promise(function(resolve){
      if(!svg){ resolve(0); return; }
      const str = svg.outerHTML
        .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
        .replace('width="100%" height="100%"', 'width="'+SIZE+'" height="'+SIZE+'"');
      const img = new Image();
      img.onload = function(){
        const c=document.createElement('canvas'); c.width=SIZE; c.height=SIZE;
        const ctx=c.getContext('2d'); ctx.drawImage(img,0,0,SIZE,SIZE);
        let n=0; const d=ctx.getImageData(0,0,SIZE,SIZE).data;
        for(let i=3;i<d.length;i+=4) if(d[i]>10) n++;
        resolve(n);
      };
      img.onerror=function(){ resolve(-1); };
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(str);
    });
  }
  try{
    for(const mode of MODES){
      for(let i=0;i<ITER;i++){
        start(mode);
        for(const s of state.cells){
          scanned++;
          const px=await paintedPixels(s.el.querySelector('svg'));
          if(px<MIN) bad.push({mode:mode,name:s.c.name,color:s.c.color&&s.c.color.n,rot:s.c.rot,px:px});
        }
      }
    }
    if(state){state.running=false;clearInterval(state.timer);}
    document.body.setAttribute('data-test', btoa(JSON.stringify({scanned:scanned,badCount:bad.length,bad:bad.slice(0,60)})));
  }catch(e){
    document.body.setAttribute('data-test', btoa(JSON.stringify({error:String(e&&e.stack||e)})));
  }
})();
</script>`;

writeFileSync(HARNESS, game.replace('</body>', reporter + '\n</body>'));

const chrome = CHROME_CANDIDATES.find(p => existsSync(p));
if (!chrome) fail('No Chrome/Chromium found. Install Chrome to run this test.');

const args = ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  '--virtual-time-budget=60000', '--dump-dom', `file://${HARNESS}`];

execFile(chrome, args, { maxBuffer: 64 * 1024 * 1024 }, (err, stdout) => {
  const m = stdout.match(/data-test="([A-Za-z0-9+/=]+)"/);
  if (!m) fail('Game harness produced no result. Open tests/.game-harness.html in a browser to debug.');
  const res = JSON.parse(Buffer.from(m[1], 'base64').toString('utf8'));
  if (res.error) fail(`Game threw while building boards:\n${res.error}`);

  console.log(`Scanned ${res.scanned} live board cells across modes: ${MODES.join(', ')} (${ITERATIONS}x each).`);

  if (res.badCount) {
    console.error(`\n✖ FAIL — ${res.badCount} blank cell(s) found. Sample:\n`);
    // group by name+color+rotation so the pattern is obvious
    const seen = new Map();
    for (const b of res.bad) {
      const k = `${b.name} / ${b.color} / rot=${b.rot}`;
      seen.set(k, (seen.get(k) || 0) + 1);
    }
    for (const [k, count] of seen) console.error(`  • ${k}  (x${count}, painted<${MIN_PX}px)`);
    console.error('');
    process.exit(1);
  }

  console.log(`\n✓ PASS — every board cell renders across all modes.\n`);
  process.exit(0);
});
