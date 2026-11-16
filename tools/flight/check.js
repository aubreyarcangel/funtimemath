#!/usr/bin/env node
/**
 * The flight check (docs/agents/measuring.md, "The flight"): the real app and the real flight in
 * Chromium, with WebGL drawn in software, at the four iPad and four phone sizes. Each screen plays
 * a session of two questions through the play break's run-up and the whole flight to the rest
 * card, and the flight's screens are checked (lib.js, screenProblems). The flight keeps to its own
 * clock, so the checks wait by the clock, never by frames. See `npm run flight-check -- --help`.
 *
 * Needs Playwright and its Chromium (installed globally), as the measure does.
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { USAGE, UsageError, fmt, parseArgs, screenProblems, screens, skyProblems } from './lib.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
/** WebGL in headless Chromium: drawn in software. */
const GL_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const STEP_MS = 30_000;

function loadPlaywright() {
  for (const attempt of [
    () => createRequire(import.meta.url)('playwright'),
    () => createRequire(path.join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'noop.js'))('playwright'),
  ]) {
    try {
      return attempt();
    } catch {
      // the next place
    }
  }
  return null;
}

const freePort = () =>
  new Promise((resolve, reject) => {
    const s = net.createServer();
    s.on('error', reject);
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });

/** Runs in the page: the 3D view's box and each control's box, and whether the point at its centre hits it. */
function look(sel) {
  const box = (e) => {
    const r = e.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  };
  const view = document.querySelector(sel.view);
  const controls = {};
  for (const [name, s] of Object.entries(sel.controls)) {
    const e = document.querySelector(s);
    if (!e || e.classList.contains('hidden') || getComputedStyle(e).visibility === 'hidden') {
      controls[name] = null;
      continue;
    }
    const b = box(e);
    const at = document.elementFromPoint(b.x + b.w / 2, b.y + b.h / 2);
    // A control under pointer-events: none (the rainbow bar) is hit when nothing but the view is over it.
    const hit = at !== null && (e.contains(at) || (getComputedStyle(e).pointerEvents === 'none' && (at.closest('.flight-view') !== null || at === e)));
    controls[name] = { box: b, hit };
  }
  return { view: view ? box(view) : null, controls };
}

async function checkScreen(browser, url, s, opts) {
  const name = `${s.w}×${s.h}${s.inset ? ` i${s.inset}` : ''}`;
  const problems = [];
  const lines = [];
  const page = await browser.newPage({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const vp = { w: s.w, h: s.h };
  let sky = '';
  const shot = async (what) => {
    if (opts.shots) await page.screenshot({ path: path.join(opts.shots, `${s.w}x${s.h}-i${s.inset}-${sky}-${what}.png`) });
  };
  const check = async (what, sel) => {
    const seen = await page.evaluate(look, sel);
    problems.push(...screenProblems(`${name} ${sky} ${what}`, seen, vp));
    lines.push(`  ${sky} ${what}: view ${seen.view ? fmt(seen.view) : 'none'}; ${Object.entries(seen.controls).map(([k, c]) => `${k} ${c ? fmt(c.box) : 'none'}`).join('; ')}`);
    await shot(what);
  };
  const skyOf = (sel) => page.evaluate((q) => document.querySelector(q)?.getAttribute('data-sky') ?? null, sel);
  const flown = [];
  try {
    await page.goto(`${url}/tools/flight/harness.html?speed=${opts.speed}&inset=${s.inset}&finished=${s.finished}`);
    await page.waitForFunction(() => window.__flight?.ready, null, { timeout: STEP_MS });
    if (!(await page.evaluate(() => window.__flight.webgl))) throw new Error('no WebGL in this browser: the flight cannot be drawn');
    await page.click('.card.rex');
    await page.click('.tile', { timeout: STEP_MS });
    for (let k = 0; k < opts.sessions; k++) {
      if (k > 0) {
        // Keep going: the next session, and the next sky.
        await page.click('.rest-actions:not(.hidden) .big-btn', { timeout: STEP_MS * 2 });
      }
      for (const v of [3, 2]) await page.click(`.num-btn[data-value="${v}"]`, { timeout: STEP_MS });
      await page.waitForSelector('.play-break', { timeout: STEP_MS });
      if (!(await page.$('.play-break .flight-view canvas'))) throw new Error('the play break is not the run-up: the flight did not load in time or could not be drawn');
      const runUp = await skyOf('.play-break .flight-view');
      sky = runUp ?? 'no-sky';
      await page.evaluate(() => window.__flight.resetBusiest());
      await check('run-up', { view: '.play-break .flight-view', controls: { home: '.session .topbar .icon-btn', repeat: '.session .topbar .repeat' } });
      await page.waitForSelector('.play-break .continue:not(.hidden)', { timeout: STEP_MS * 2 });
      await check('run-up, keep playing', { view: '.play-break .flight-view', controls: { home: '.session .topbar .icon-btn', 'keep playing': '.play-break .continue' } });
      await page.click('.play-break .continue');
      for (const v of [1, 4]) await page.click(`.num-btn[data-value="${v}"]`, { timeout: STEP_MS });
      await page.waitForSelector('.screen.flight canvas', { timeout: STEP_MS });
      const flight = await skyOf('.screen.flight .flight-view');
      flown.push({ runUp, flight });
      sky = flight ?? 'no-sky';
      await page.evaluate(() => window.__flight.resetBusiest());
      // Into the flying: the run-up and the leap take 10.4 s of the flight's clock.
      await page.waitForSelector('.screen.flight .flight-power.on', { timeout: STEP_MS * 2 });
      await page.waitForTimeout(600);
      await check('flying', { view: '.screen.flight .flight-view', controls: { home: '.screen.flight .topbar .icon-btn', repeat: '.screen.flight .topbar .repeat', 'rainbow bar': '.screen.flight .flight-power' } });
      await page.waitForSelector('.rest', { timeout: STEP_MS * 3 });
      const b = await page.evaluate(() => window.__flight.busiest);
      lines.push(`  ${sky}: then the rest card; the busiest frame of the flight drew ${b ? `${b.calls} draw calls, ${b.triangles} triangles, ${b.points} points` : '(not measured)'}`);
    }
    problems.push(...skyProblems(name, flown, s.finished));
  } catch (e) {
    problems.push(`${name}: ${String(e.message ?? e).split('\n')[0]}`);
    await shot('stopped').catch(() => undefined);
  }
  for (const e of errors) problems.push(`${name}: page error: ${e}`);
  await page.close();
  return { name, lines, problems };
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (e) {
    if (e instanceof UsageError) {
      console.error(`${e.message}\n\n${USAGE}`);
      return 2;
    }
    throw e;
  }
  if (opts.help) {
    console.log(USAGE);
    return 0;
  }
  const playwright = loadPlaywright();
  if (!playwright) {
    console.error('Playwright is not installed (npm install -g playwright; playwright install chromium).');
    return 2;
  }
  if (opts.shots) fs.mkdirSync(opts.shots, { recursive: true });
  const { createServer } = await import('vite');
  const port = await freePort();
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), 'flight-vite-'));
  const server = await createServer({
    root: ROOT,
    configFile: path.join(ROOT, 'vite.config.ts'),
    cacheDir,
    logLevel: 'silent',
    clearScreen: false,
    server: { host: '127.0.0.1', port, strictPort: true, hmr: false, watch: null },
  });
  let browser;
  try {
    await server.listen();
    browser = await playwright.chromium.launch({ args: GL_ARGS });
    const url = `http://127.0.0.1:${port}`;
    const all = screens(opts.sizes, opts.from);
    console.log(`The flight, at ${all.length} screens, ${opts.sessions} session${opts.sessions > 1 ? 's' : ''} in a row at each, its clock ${opts.speed} times as fast:`);
    const results = [];
    // Two at a time: WebGL in software is heavy.
    for (let i = 0; i < all.length; i += 2) {
      results.push(...(await Promise.all(all.slice(i, i + 2).map((s) => checkScreen(browser, url, s, opts)))));
    }
    for (const r of results) console.log(`${r.name}\n${r.lines.join('\n')}`);
    const problems = results.flatMap((r) => r.problems);
    console.log(problems.length ? `Problems (${problems.length}):\n${problems.map((p) => `  ${p}`).join('\n')}` : 'Problems: none');
    return problems.length ? 1 : 0;
  } finally {
    await browser?.close();
    await server.close();
    fs.rmSync(cacheDir, { recursive: true, force: true });
  }
}

main().then(
  (code) => process.exit(code),
  (e) => {
    console.error(e);
    process.exit(2);
  },
);
