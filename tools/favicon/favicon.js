#!/usr/bin/env node
/**
 * Draws the PNG icons from public/favicon.svg: favicon-32.png for browsers that
 * take no SVG icon, and apple-touch-icon.png (180 px) for the iPad home screen.
 * The home-screen icon fills the whole square with the tile's purple, since iOS
 * rounds the corners itself and fills transparency with black, and draws the
 * frame smaller so it sits inside those corners. Run `node tools/favicon/favicon.js`
 * after changing the SVG, and commit the PNGs.
 *
 * Needs the globally installed Playwright and its Chromium, as tools/measure does;
 * they are not a dependency of the app.
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLIC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public');
const TILE = '<rect width="64" height="64" rx="14" fill="#7a3fc2"/>';
/** How much of its size the frame keeps on the home-screen icon. */
const TOUCH_SCALE = 0.82;

function loadPlaywright() {
  try {
    return createRequire(import.meta.url)('playwright');
  } catch {
    const global = execSync('npm root -g', { encoding: 'utf8' }).trim();
    return createRequire(path.join(global, 'noop.js'))('playwright');
  }
}

/** The tile as a full-bleed square, with everything on it scaled about the centre. */
function touchSvg(svg) {
  if (!svg.includes(TILE)) throw new Error(`public/favicon.svg no longer has the tile ${TILE}; update tools/favicon/favicon.js`);
  const [head, rest] = svg.split(TILE);
  const body = rest.slice(0, rest.lastIndexOf('</svg>'));
  const t = `translate(32 32) scale(${TOUCH_SCALE}) translate(-32 -32)`;
  return `${head}<rect width="64" height="64" fill="#7a3fc2"/><g transform="${t}">${body}</g></svg>`;
}

async function main() {
  const svg = fs.readFileSync(path.join(PUBLIC, 'favicon.svg'), 'utf8');
  const browser = await loadPlaywright().chromium.launch();
  const page = await browser.newPage();
  for (const [file, size, source] of [['favicon-32.png', 32, svg], ['apple-touch-icon.png', 180, touchSvg(svg)]]) {
    const src = `data:image/svg+xml;base64,${Buffer.from(source).toString('base64')}`;
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<style>body{margin:0}img{display:block}</style><img src="${src}" width="${size}" height="${size}">`);
    await page.waitForFunction(() => document.querySelector('img')?.complete);
    await page.screenshot({ path: path.join(PUBLIC, file), omitBackground: true });
    console.log(`wrote public/${file}`);
  }
  await browser.close();
}

main();
