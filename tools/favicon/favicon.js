#!/usr/bin/env node
/**
 * Draws the site's icons and its link-preview picture from the Sky Tiger, the flight's hero
 * (src/flight/tiger.ts), as tools/flight/tiger.html renders it:
 * - favicon-32.png: the tiger's head and horn on a dark rounded tile, for the browser tab;
 * - apple-touch-icon.png (180 px): the same head on a full-bleed dark square for the iPad home
 *   screen, since iOS rounds the corners itself and fills transparency with black;
 * - og-image.jpg (1200 × 630): the link preview (og:image): the tiger flying toward the places of all nine
 *   games, as the hub's tiles draw them, under a headline. A JPEG, a fraction of a PNG's size, since some apps skip a big one.
 * The owner chose the tiger for these on 2026-11-27, and chose this link preview from four on 2026-12-27. Nothing is drawn from the owner's print:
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
/** The link preview: the flying tiger, drawn at twice its size with nothing behind it, and where it goes. */
const PREVIEW = { width: 1200, height: 630, headline: ['Nine games.', 'One tiger.'] };
const FLY = { query: 'pose=fly&ph=0.3&yaw=235&dist=10.5&pitch=6&bg=none', width: 1100, height: 800 };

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

/** The link preview: the tiger, the headline, and a tile for each game, its place drawn by the themes in the game's own colour. */
async function preview(browser) {
  const tigerPage = await browser.newPage({ viewport: { width: FLY.width, height: FLY.height }, deviceScaleFactor: 2 });
  await tigerPage.goto(`${SERVER}/tools/flight/tiger.html?${FLY.query}`);
  await tigerPage.waitForFunction(() => window.__tiger?.ready, null, { timeout: 60000 });
  const tiger = await tigerPage.screenshot({ omitBackground: true });
  await tigerPage.close();

  const font = fs.readFileSync(path.join(HERE, 'font/nunito-latin-wght-normal.woff2'));
  const page = await browser.newPage({ viewport: { width: PREVIEW.width, height: PREVIEW.height } });
  await page.goto(`${SERVER}/tools/flight/tiger.html`); // any page of the server's, so the app's modules can be imported
  await page.setContent(
    `<style>
      @font-face { font-family: Nunito; font-weight: 200 1000; src: url(data:font/woff2;base64,${font.toString('base64')}) format('woff2'); }
      html, body { margin: 0; }
      body { position: relative; width: ${PREVIEW.width}px; height: ${PREVIEW.height}px; overflow: hidden; background: linear-gradient(#6fcbff, #d6f3ff); }
      h1, #hill, #tiger, #tiles { position: absolute; }
      h1 { left: 48px; top: 34px; margin: 0; font: 900 92px/1.02 Nunito; letter-spacing: -.01em; white-space: nowrap; color: #fff; -webkit-text-stroke: 18px #1b1440; paint-order: stroke fill; }
      h1 span { display: block; }
      h1 span:last-child { color: #ffd23f; }
      #hill { left: -100px; top: 500px; width: 1400px; height: 400px; border-radius: 50%; background: #7ad65a; border: 6px solid #2b2340; }
      #tiger { left: -130px; top: 180px; width: 815px; }
      #tiles { left: 640px; top: 34px; display: grid; grid-template-columns: repeat(3, 170px); gap: 24px 16px; transform: rotate(3deg); }
      .tile { height: 158px; border: 5px solid #2b2340; border-radius: 28px; background: #fff; padding: 6px; box-sizing: border-box; box-shadow: 0 7px 0 #2b2340; }
      .tile:nth-child(2n) { transform: rotate(-3deg); }
      .tile div { height: 100%; box-sizing: border-box; border: 4px solid #2b2340; border-radius: 20px; overflow: hidden; }
      .tile svg { display: block; width: 100%; height: 100%; }
    </style><div id="hill"></div><div id="tiles"></div><img id="tiger" src="data:image/png;base64,${tiger.toString('base64')}">
    <h1>${PREVIEW.headline.map((line) => `<span>${line}</span>`).join('')}</h1>`,
  );
  await page.evaluate(async (server) => {
    const { GAME_MODULES } = await import(`${server}/src/games/registry.ts`);
    const { dinosaurPlaces } = await import(`${server}/src/theme/dinosaurs-places.ts`);
    const { unicornPlaces } = await import(`${server}/src/theme/unicorns-places.ts`);
    // The two worlds by turns, so both are in the picture.
    document.querySelector('#tiles').innerHTML = GAME_MODULES.map((game, i) => `<div class="tile"><div>${(i % 2 ? unicornPlaces : dinosaurPlaces)[game.id](game.colour.sky)}</div></div>`).join('');
    await document.fonts.load('900 92px Nunito');
    await document.querySelector('#tiger').decode();
  }, SERVER);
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
