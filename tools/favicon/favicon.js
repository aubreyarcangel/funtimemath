#!/usr/bin/env node
/**
 * Draws the site's icons and its link-preview picture from the Sky Tiger, the flight's hero
 * (src/flight/tiger.ts), as tools/flight/tiger.html renders it:
 * - favicon-32.png: the tiger's head and horn on a dark rounded tile, for the browser tab;
 * - apple-touch-icon.png (180 px): the same head on a full-bleed dark square for the iPad home
 *   screen, since iOS rounds the corners itself and fills transparency with black;
 * - og-image.jpg (1200 × 630): the link preview (og:image): the flight's own leap off the rainbow, with a
 *   headline and one of the games' ten frames, so the picture says what the site is as well as who is in it.
 *   A JPEG, since the sky is all soft shading: a PNG of it is several times the size, and some apps skip a big one.
 * The owner chose the tiger for these on 2026-11-27, and asked for the game and a headline beside it on 2026-12-27. Nothing is drawn from the owner's print:
 * the pictures are screenshots of the app's own code-drawn tiger (docs/originality/sky-tiger.md).
 *
 * Needs the Vite dev server running (`npm run dev`; pass its address if it is not
 * http://localhost:5173) and the globally installed Playwright and its Chromium, as tools/measure
 * does; they are not a dependency of the app. Run `node tools/favicon/favicon.js [server]` after
 * changing the tiger, look at the pictures and commit them. `--preview` draws the link preview alone and leaves the
 * icons as they are.
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.resolve(HERE, '../../public');
const args = process.argv.slice(2);
const PREVIEW_ONLY = args.includes('--preview');
const SERVER = args.find((a) => !a.startsWith('--')) ?? 'http://localhost:5173';
/** The tiger viewer's own clear colour: the dark of the print's night sky. */
const SKY = '#1a171e';
/** The head and horn, standing, three-quarters from the front, in a 1600 px render. */
const HEAD = { query: 'pose=stand&yaw=140&dist=9&pitch=6', size: 1600, clip: { x: 225, y: 268, width: 580, height: 580 } };
/**
 * The link preview. The flight is drawn wider than the picture, and `crop` of it (CSS px) is enlarged to fill the
 * picture: the tiger on the right, the left for the words. `leapMs` is how far into the whole flight the tiger rears over the rainbow.
 */
const PREVIEW = { width: 1200, height: 630, wide: 1700, crop: { x: 100, y: 14, width: 1000, height: 525 }, leapMs: 8800, headline: ['Make ten,', 'then fly!'], filled: 8 };

function loadPlaywright() {
  try {
    return createRequire(import.meta.url)('playwright');
  } catch {
    const global = execSync('npm root -g', { encoding: 'utf8' }).trim();
    return createRequire(path.join(global, 'noop.js'))('playwright');
  }
}

async function renderTiger(browser, query, width, height, clip) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(`${SERVER}/tools/flight/tiger.html?${query}`);
  await page.waitForFunction(() => window.__tiger?.ready, null, { timeout: 60000 });
  const png = await page.screenshot(clip ? { clip } : {});
  await page.close();
  return png;
}

/** Draws the picture at `size` px on the dark sky, rounded by `radius` (a share of the size), scaled by `scale` about the centre. */
async function tile(browser, picture, size, radius, scale, file) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  const src = `data:image/png;base64,${picture.toString('base64')}`;
  const inner = Math.round(size * scale);
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}div{width:${size}px;height:${size}px;border-radius:${radius * size}px;background:${SKY};overflow:hidden;display:grid;place-items:center}img{display:block}</style>` +
      `<div><img src="${src}" width="${inner}" height="${inner}"></div>`,
  );
  await page.waitForFunction(() => document.querySelector('img')?.complete);
  await page.screenshot({ path: path.join(PUBLIC, file), omitBackground: true });
  await page.close();
  console.log(`wrote public/${file}`);
}

/** The flight's leap, from the real app on the flight check's harness, without the top bar. */
async function renderLeap(browser) {
  const page = await browser.newPage({ viewport: { width: PREVIEW.wide, height: PREVIEW.height }, deviceScaleFactor: PREVIEW.width / PREVIEW.crop.width });
  const advance = (ms) => page.evaluate((m) => window.__flight.advance(m), ms);
  const answer = async (...values) => {
    for (const v of values) await page.click(`.num-btn[data-value="${v}"]`);
  };
  await page.goto(`${SERVER}/tools/flight/harness.html?clock=manual`);
  await page.waitForFunction(() => window.__flight?.ready);
  await page.addStyleTag({ content: '.topbar { visibility: hidden !important; }' });
  await page.locator('button', { hasText: 'Rex' }).first().click();
  await page.locator('.hub .tile').first().click();
  await answer(3, 2);
  await page.waitForSelector('.play-break .flight-view canvas');
  for (let i = 0; i < 30 && !(await page.$('.play-break .continue:not(.hidden)')); i++) await advance(1000);
  await page.click('.play-break .continue');
  await answer(1, 4);
  await page.waitForSelector('.screen.flight canvas');
  await advance(PREVIEW.leapMs);
  const png = await page.screenshot({ clip: PREVIEW.crop });
  await page.close();
  return png;
}

/** The link preview: the leap, the headline, and a ten frame drawn by the games' own renderer. */
async function preview(browser) {
  const leap = await renderLeap(browser);
  const font = fs.readFileSync(path.join(HERE, 'font/nunito-latin-wght-normal.woff2'));
  const page = await browser.newPage({ viewport: { width: PREVIEW.width, height: PREVIEW.height } });
  await page.goto(`${SERVER}/tools/flight/tiger.html`); // any page of the server's, so the renderer can be imported
  await page.setContent(
    `<style>
      @font-face { font-family: Nunito; font-weight: 200 1000; src: url(data:font/woff2;base64,${font.toString('base64')}) format('woff2'); }
      html, body { margin: 0; }
      body { position: relative; width: ${PREVIEW.width}px; height: ${PREVIEW.height}px; overflow: hidden; background: url(data:image/png;base64,${leap.toString('base64')}); }
      h1 { position: absolute; left: 56px; top: 40px; margin: 0; font: 900 118px/1.02 Nunito; letter-spacing: -.01em; color: #fff; -webkit-text-stroke: 18px #1b1440; paint-order: stroke fill; }
      h1 span { display: block; }
      h1 span:last-child { color: #ffd23f; }
      #frame { position: absolute; left: 60px; top: 352px; width: 500px; transform: rotate(-4deg); filter: drop-shadow(0 10px 0 #1b1440); }
      #frame svg { display: block; width: 100%; }
    </style><h1>${PREVIEW.headline.map((line) => `<span>${line}</span>`).join('')}</h1><div id="frame"></div>`,
  );
  await page.evaluate(
    async ([server, filled]) => {
      const { renderFrames } = await import(`${server}/src/pictures/render.ts`);
      const cell = (i) => (i < filled ? 'one' : 'more');
      const frame = [0, 1].map((row) => [0, 1, 2, 3, 4].map((i) => cell(row * 5 + i)));
      document.querySelector('#frame').append(renderFrames(document, { frames: [frame] }, { counters: 'shown' }));
      await document.fonts.load('900 118px Nunito');
    },
    [SERVER, PREVIEW.filled],
  );
  await page.screenshot({ path: path.join(PUBLIC, 'og-image.jpg'), type: 'jpeg', quality: 88 });
  await page.close();
  console.log('wrote public/og-image.jpg');
}

async function icons(browser) {
  const head = await renderTiger(browser, HEAD.query, HEAD.size, HEAD.size, HEAD.clip);
  await tile(browser, head, 32, 14 / 64, 1, 'favicon-32.png');
  await tile(browser, head, 180, 0, 1, 'apple-touch-icon.png');
}

async function main() {
  const browser = await loadPlaywright().chromium.launch();
  try {
    if (!PREVIEW_ONLY) await icons(browser);
    await preview(browser);
  } finally {
    await browser.close();
  }
}

main();
