// PROTOTYPE, throwaway. Screenshots every variant of Match maker's picture and lays them out as contact sheets.
// Run from the repo root:  NODE_PATH=$(npm root -g) node prototypes/match-maker-rows/shoot.cjs [d]
// With no argument: Now, A, B, C. With `d`: C, B, D, D2 on strips of 20 (sheets named sheet-d-...);
// NO_D2=1 leaves D2 out (it was tried and not kept: the solid line cut each lane into a grid of four).
// Output: prototypes/match-maker-rows/shots/ (git-ignored), and the measurements in shots/info[-d].json.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(__dirname, 'shots');
const PORT = 5199;
const BASE = `http://localhost:${PORT}/prototypes/match-maker-rows/index.html`;
const SET_D = process.argv[2] === 'd';
const VARIANTS = SET_D ? (process.env.NO_D2 ? ['C', 'B', 'D'] : ['C', 'B', 'D', 'D2']) : ['now', 'A', 'B', 'C'];
const LABEL = { now: 'Now', A: 'A', B: 'B', C: 'C', D: 'D', D2: 'D2' };
const LAND = { width: 1180, height: 820 };
const PORT_VIEW = { width: 744, height: 1133 };
const SHOTS = SET_D ? [
  { id: 'd-1-twenty-landscape', view: LAND, q: 'size=20&top=13&bottom=9' },
  { id: 'd-2-twenty-help', view: LAND, q: 'size=20&top=13&bottom=9&help=1' },
  { id: 'd-3-twenty-portrait', view: PORT_VIEW, q: 'size=20&top=13&bottom=9' },
  { id: 'd-4-ten-over-fourteen', view: LAND, q: 'size=20&top=10&bottom=14' },
] : [
  { id: '1-ten-landscape', view: LAND, q: 'size=10&top=5&bottom=8' },
  { id: '2-ten-portrait', view: PORT_VIEW, q: 'size=10&top=5&bottom=8' },
  { id: '3-ten-help', view: LAND, q: 'size=10&top=5&bottom=8&help=1' },
  { id: '4-twenty-landscape', view: LAND, q: 'size=20&top=13&bottom=9' },
  { id: '5-five-landscape', view: LAND, q: 'size=5&top=3&bottom=4' },
];

async function waitForServer() {
  for (let i = 0; i < 100; i++) {
    try {
      const r = await fetch(BASE);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('vite did not start');
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const vite = spawn(path.join(ROOT, 'node_modules/.bin/vite'), ['--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
  try {
    await waitForServer();
    const browser = await chromium.launch();
    const info = {};
    for (const shot of SHOTS) {
      for (const v of VARIANTS) {
        const ctx = await browser.newContext({ viewport: shot.view, deviceScaleFactor: 2 });
        const page = await ctx.newPage();
        page.on('pageerror', (e) => console.error(shot.id, v, e.message));
        await page.goto(`${BASE}?v=${v}&${shot.q}`);
        await page.waitForFunction(() => window.__ready || window.__error, null, { timeout: 30000 });
        const err = await page.evaluate(() => window.__error);
        if (err) throw new Error(`${shot.id} ${v}: ${err}`);
        info[`${shot.id}/${v}`] = await page.evaluate(() => window.__info);
        await page.screenshot({ path: path.join(OUT, `${shot.id}-${v}.png`) });
        await ctx.close();
      }
      // The contact sheet: landscape shots two by two, portrait ones in a row; about 2400 px wide.
      const portrait = shot.view.height > shot.view.width;
      const cols = portrait ? 4 : 2;
      const cellW = portrait ? 575 : 1170;
      const html = `<!doctype html><html><body style="margin:0;background:#fff;font-family:system-ui,sans-serif">
        <div style="display:grid;grid-template-columns:repeat(${cols},${cellW}px);gap:20px;padding:20px">
        ${VARIANTS.map((v) => `<figure style="margin:0"><figcaption style="font-size:44px;font-weight:800;color:#222;padding:0 0 8px 4px">${LABEL[v]}</figcaption>
          <img style="width:${cellW}px;display:block;border:2px solid #999" src="file://${path.join(OUT, `${shot.id}-${v}.png`)}"></figure>`).join('')}
        </div></body></html>`;
      const sheetHtml = path.join(OUT, `sheet-${shot.id}.html`);
      fs.writeFileSync(sheetHtml, html);
      const ctx = await browser.newContext({ viewport: { width: cols * cellW + (cols + 1) * 20, height: 400 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      await page.goto(`file://${sheetHtml}`);
      await page.waitForLoadState('load');
      await page.screenshot({ path: path.join(OUT, `sheet-${shot.id}.png`), fullPage: true });
      await ctx.close();
      fs.unlinkSync(sheetHtml);
    }
    fs.writeFileSync(path.join(OUT, SET_D ? 'info-d.json' : 'info.json'), JSON.stringify(info, null, 1));
    await browser.close();
  } finally {
    vite.kill();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
