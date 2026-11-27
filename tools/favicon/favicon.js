#!/usr/bin/env node
/**
 * Draws the site's icons and its link-preview picture from the Sky Tiger, the flight's hero
 * (src/flight/tiger.ts), as tools/flight/tiger.html renders it:
 * - favicon-32.png: the tiger's head and horn on a dark rounded tile, for the browser tab;
 * - apple-touch-icon.png (180 px): the same head on a full-bleed dark square for the iPad home
 *   screen, since iOS rounds the corners itself and fills transparency with black;
 * - og-image.png (1200 × 630): the whole tiger rearing, for the link preview (og:image).
 * The owner chose the tiger for these on 2026-11-27. Nothing is drawn from the owner's print:
 * the pictures are screenshots of the app's own code-drawn tiger (docs/originality/sky-tiger.md).
 *
 * Needs the Vite dev server running (`npm run dev`; pass its address if it is not
 * http://localhost:5173) and the globally installed Playwright and its Chromium, as tools/measure
 * does; they are not a dependency of the app. Run `node tools/favicon/favicon.js [server]` after
 * changing the tiger, look at the PNGs and commit them.
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const PUBLIC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public');
const SERVER = process.argv[2] ?? 'http://localhost:5173';
/** The tiger viewer's own clear colour: the dark of the print's night sky. */
const SKY = '#1a171e';
/** The head and horn, standing, three-quarters from the front, in a 1600 px render. */
const HEAD = { query: 'pose=stand&yaw=140&dist=9&pitch=6', size: 1600, clip: { x: 225, y: 268, width: 580, height: 580 } };
/** The whole tiger rearing, framed for a 1200 × 630 preview. */
const REAR = { query: 'pose=rear&yaw=105&dist=8.5', width: 1200, height: 630 };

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

async function main() {
  const browser = await loadPlaywright().chromium.launch();
  const head = await renderTiger(browser, HEAD.query, HEAD.size, HEAD.size, HEAD.clip);
  await tile(browser, head, 32, 14 / 64, 1, 'favicon-32.png');
  await tile(browser, head, 180, 0, 1, 'apple-touch-icon.png');
  fs.writeFileSync(path.join(PUBLIC, 'og-image.png'), await renderTiger(browser, REAR.query, REAR.width, REAR.height));
  console.log('wrote public/og-image.png');
  await browser.close();
}

main();
