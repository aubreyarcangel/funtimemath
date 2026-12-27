#!/usr/bin/env node
/**
 * The flight check (docs/agents/measuring.md, "The flight"): the real app and the real flight in
 * Chromium, with WebGL drawn in software, at the four iPad and four phone sizes. Each screen plays
 * a session of two questions through the play break's run-up and the whole flight to the rest
 * card, and the flight's screens are checked (lib.js, screenProblems). The flight's clock is the
 * harness's: it moves a fixed time for each frame drawn and is held while a screen is looked at, so
 * every run looks at the same moments however fast the machine draws. See `npm run flight-check -- --help`.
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
import { USAGE, UsageError, boxProblems, fmt, hubProblems, parseArgs, screenProblems, screens, skyProblems } from './lib.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
/** WebGL in headless Chromium: drawn in software. */
const GL_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
/** The longest wait for one step; software WebGL under load once took longer than 30 s (CI run 125). */
const STEP_MS = 45_000;
/** The canvas's pixels for each CSS px, unless screenshots are asked for: nothing checked reads a pixel. */
const PIXELS = 0.1;
/** How many screens are played at once. */
const AT_ONCE = 5;
/** How far inside the screen's edges the tiger standing at the play break's stop must keep, wings and all (px). */
const TIGER_MARGIN = 8;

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

/** Runs in the page: the box round everything matched by `sel` (null when nothing is), and each control's box by name. */
function boxesOf({ pieces, controls }) {
  const union = (els) => {
    const rs = els.map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0 || r.height > 0);
    if (rs.length === 0) return null;
    const x = Math.min(...rs.map((r) => r.left));
    const y = Math.min(...rs.map((r) => r.top));
    return { x, y, w: Math.max(...rs.map((r) => r.right)) - x, h: Math.max(...rs.map((r) => r.bottom)) - y };
  };
  const out = { pieces: {}, controls: {} };
  for (const [name, sel] of Object.entries(pieces)) {
    if (sel.endsWith(' *each')) {
      [...document.querySelectorAll(sel.slice(0, -6))].forEach((e, i) => (out.pieces[`${name} ${i + 1}`] = union([e])));
    } else out.pieces[name] = union([...document.querySelectorAll(sel)]);
  }
  for (const [name, sel] of Object.entries(controls)) out.controls[name] = union([...document.querySelectorAll(sel)]);
  return out;
}

/**
 * Runs in the page: each hub tile as laid out (its own size, its centre on the screen, its turn, its box-shadow, and
 * the box of the suggestion's star in the tile's own px), and the boxes the tiles must keep clear of.
 */
function hubLook() {
  const box = (e) => {
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  };
  const tiles = [...document.querySelectorAll('.hub .tile')].map((t, i) => {
    const r = t.getBoundingClientRect();
    const cs = getComputedStyle(t);
    const after = getComputedStyle(t, '::after');
    const px = (v) => parseFloat(v) || 0;
    const star = after.content && after.content !== 'none' && after.display !== 'none'
      ? { x: px(cs.borderLeftWidth) + px(after.left), y: px(cs.borderTopWidth) + px(after.top), w: px(after.width), h: px(after.height) }
      : null;
    return {
      name: t.getAttribute('aria-label') ?? `tile ${i + 1}`,
      cx: r.x + r.width / 2,
      cy: r.y + r.height / 2,
      w: t.offsetWidth,
      h: t.offsetHeight,
      transform: cs.transform,
      shadow: cs.boxShadow,
      star,
      highlighted: t.classList.contains('highlighted'),
      cut: (() => {
        const n = t.querySelector('.tile-name');
        return n !== null && n.scrollWidth > n.clientWidth + 0.5;
      })(),
    };
  });
  const q = (s) => box(document.querySelector(s));
  return {
    tiles,
    avoid: { back: q('.hub .topbar .icon-btn'), 'name tag': q('.hub .topbar .who'), moon: q('.hub .topbar .my-sky-btn'), repeat: q('.hub .topbar .repeat'), character: q('.hub .character') },
  };
}

/**
 * A screen, played again once when its only problem was a wait that ran out: software WebGL on a loaded runner can
 * take longer than any one step should (CI run 125). Any other problem, or a second wait that runs out, stands.
 */
async function checkOnce(browser, url, s, opts) {
  const first = await checkScreen(browser, url, s, opts);
  if (!(first.problems.length > 0 && first.problems.every((p) => / Timeout \d+ms exceeded/.test(p)))) return first;
  const again = await checkScreen(browser, url, s, opts);
  return { ...again, lines: [`  (played again: ${first.problems.join('; ')})`, ...again.lines] };
}

/** Thrown to stop a screen after its hubs, with --hub-only. */
class HubOnly extends Error {}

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
    // A screenshot that cannot be taken in time (software WebGL under load) is noted, not a problem of the app.
    if (opts.shots) await page.screenshot({ path: path.join(opts.shots, `${s.w}x${s.h}-i${s.inset}-${sky}-${what}.png`) }).catch((e) => lines.push(`  (no screenshot of ${what}: ${String(e.message).split('\n')[0]})`));
  };
  const check = async (what, sel) => {
    const seen = await page.evaluate(look, sel);
    problems.push(...screenProblems(`${name} ${sky} ${what}`, seen, vp));
    lines.push(`  ${sky} ${what}: view ${seen.view ? fmt(seen.view) : 'none'}; ${Object.entries(seen.controls).map(([k, c]) => `${k} ${c ? fmt(c.box) : 'none'}`).join('; ')}`);
    await shot(what);
  };
  /** Pieces that must be wholly on the screen and clear of the controls (issue #117). */
  const checkBoxes = async (what, sel, margin = 0) => {
    const seen = await page.evaluate(boxesOf, sel);
    problems.push(...boxProblems(`${name} ${sky} ${what}`, seen.pieces, vp, seen.controls, margin));
    const listed = Object.entries(seen.pieces);
    lines.push(`  ${sky} ${what}: ${listed.length > 4 ? `${listed.length} pieces` : listed.map(([k, b]) => `${k} ${b ? fmt(b) : 'none'}`).join('; ')}`);
    await shot(what);
  };
  /** The hub's tiles, still (reduced motion: no rise; the nudge is allowed for at its largest), clear of the top bar and the character. */
  const checkHub = async (who) => {
    await page.waitForSelector('.hub .tile', { timeout: STEP_MS });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const seen = await page.evaluate(hubLook);
    const { boxes, problems: found } = hubProblems(`${name} ${who} hub`, seen, vp);
    problems.push(...found);
    if (seen.tiles.length === 0) problems.push(`${name} ${who} hub: no tiles`);
    const tiles = seen.tiles.map((t) => `${t.name} ${Math.round(t.w)}×${Math.round(t.h)}, as drawn ${fmt(boxes[t.name])}`);
    lines.push(`  ${who} hub: ${tiles.join('; ')}; ${Object.entries(seen.avoid).map(([k, b]) => `${k} ${b ? fmt(b) : 'none'}`).join('; ')}`);
    const was = sky;
    sky = `${who}-hub`;
    await shot('tiles');
    sky = was;
    await page.emulateMedia({ reducedMotion: null });
  };
  const skyOf = (sel) => page.evaluate((q) => document.querySelector(q)?.getAttribute('data-sky') ?? null, sel);
  /** Runs the flight's clock until `sel` is on the page (when given) and `ms` more, and holds it there. */
  const runTo = async (ms, sel) => {
    let timer;
    const late = new Promise((_, reject) => (timer = setTimeout(() => reject(new Error(`runTo ${sel ?? `${ms} ms`}: Timeout ${STEP_MS * 3}ms exceeded.`)), STEP_MS * 3)));
    await Promise.race([page.evaluate(([m, q]) => window.__flight.runTo(m, q), [ms, sel]), late]).finally(() => clearTimeout(timer));
  };
  const run = () => page.evaluate(() => window.__flight.run());
  const hold = () => page.evaluate(() => window.__flight.hold());
  const flown = [];
  try {
    await page.goto(`${url}/tools/flight/harness.html?clock=frames${opts.shots ? '' : `&pixels=${PIXELS}`}&inset=${s.inset}&finished=${s.finished}`);
    await page.waitForFunction(() => window.__flight?.ready, null, { timeout: STEP_MS });
    // The hubs' tiles (Interpretation 70): Sparkle's seven, then all eight games, then Rex's one.
    await page.click('.card.sparkle');
    await checkHub('sparkle');
    // Every game open, as later in grade 1: Make-ten mover joins, its longest name on a copy of the third tile, suggested.
    await page.evaluate(() => {
      const third = document.querySelectorAll('.hub .tile')[2];
      const more = third.cloneNode(true);
      more.setAttribute('aria-label', 'Make-ten mover');
      more.querySelector('.tile-name').textContent = 'Make-ten mover';
      document.querySelector('.hub .tile.highlighted')?.classList.remove('highlighted');
      more.classList.add('highlighted');
      third.before(more);
    });
    await checkHub('sparkle, every game,');
    await page.click('.hub .topbar .icon-btn');
    await page.click('.card.rex');
    await checkHub('rex');
    if (opts.hubOnly) throw new HubOnly();
    if (!(await page.evaluate(() => window.__flight.webgl))) throw new Error('no WebGL in this browser: the flight cannot be drawn');
    await page.click('.tile', { timeout: STEP_MS });
    for (let k = 0; k < opts.sessions; k++) {
      if (k > 0) {
        // Keep going: the next session, and the next sky.
        await page.click('.rest-actions:not(.hidden) .big-btn', { timeout: STEP_MS * 2 });
      }
      await hold(); // each part starts held, at its first moment
      for (const v of [3, 2]) await page.click(`.num-btn[data-value="${v}"]`, { timeout: STEP_MS });
      await page.waitForSelector('.play-break', { timeout: STEP_MS });
      if (!(await page.$('.play-break .flight-view canvas'))) throw new Error('the play break is not the run-up: the flight did not load in time or could not be drawn');
      const runUp = await skyOf('.play-break .flight-view');
      sky = runUp ?? 'no-sky';
      await page.evaluate(() => window.__flight.resetBusiest());
      await check('run-up', { view: '.play-break .flight-view', controls: { home: '.session .topbar .icon-btn', repeat: '.session .topbar .repeat' } });
      await run();
      await page.waitForSelector('.play-break .continue:not(.hidden)', { timeout: STEP_MS * 2 });
      await check('run-up, keep playing', { view: '.play-break .flight-view', controls: { home: '.session .topbar .icon-btn', 'keep playing': '.play-break .continue' } });
      // The tiger stands at the stop with its wings open: wholly inside the screen, with room to spare. Measured once the
      // camera has come round beside it and is still (about 3 s of the flight's clock after the stop), the pose a child looks at.
      await runTo(6000);
      const t = await page.evaluate(() => window.__flight.tiger());
      const tiger = t && { x: t.x * s.w, y: t.y * s.h, w: t.w * s.w, h: t.h * s.h };
      problems.push(...boxProblems(`${name} ${sky} run-up stop`, { tiger }, vp, {}, TIGER_MARGIN));
      lines.push(`  ${sky} run-up stop: tiger ${tiger ? fmt(tiger) : 'none'}`);
      await page.click('.play-break .continue');
      for (const v of [1, 4]) await page.click(`.num-btn[data-value="${v}"]`, { timeout: STEP_MS });
      await page.waitForSelector('.screen.flight canvas', { timeout: STEP_MS });
      const flight = await skyOf('.screen.flight .flight-view');
      const act = await page.evaluate(() => document.querySelector('.screen.flight .flight-view')?.getAttribute('data-act') ?? null);
      flown.push({ act, runUp, flight });
      sky = flight ?? 'no-sky';
      await page.evaluate(() => window.__flight.resetBusiest());
      const topbar = { home: '.screen.flight .topbar .icon-btn', repeat: '.screen.flight .topbar .repeat' };
      const bar = { ...topbar, 'name tag': '.screen.flight .topbar .who' };
      if (act === 'flight') {
        // Into the flying: the run-up and the leap take 10.4 s of the flight's clock.
        await runTo(2400, '.screen.flight .flight-power.on');
        await check('flying', { view: '.screen.flight .flight-view', controls: { ...topbar, 'rainbow bar': '.screen.flight .flight-power' } });
        // The glide: the session's constellation snaps together over the view, under the top bar (issue #117).
        await runTo(3000, '.screen.flight .flight-constellation');
        await checkBoxes('constellation', { pieces: { constellation: '.screen.flight .flight-constellation .sky-star' }, controls: bar });
      } else {
        // One of the tiger's other acts (Interpretation 82), left to play itself: what the child touches, then the picture it makes.
        await runTo(2000, '.screen.flight canvas');
        const stones = act === 'moonDance' ? Object.fromEntries([1, 2, 3, 4, 5].map((i) => [`stone ${i}`, `.act-pads button:nth-child(${i})`])) : {};
        await check(act, { view: '.screen.flight .flight-view', controls: { ...topbar, ...stones } });
        await runTo(1600, '.screen.flight .act-picture.whole');
        await checkBoxes(`${act} constellation`, { pieces: { constellation: '.screen.flight .act-picture .sky-star' }, controls: bar });
      }
      await run();
      await page.waitForSelector('.rest', { timeout: STEP_MS * 3 });
      const b = await page.evaluate(() => window.__flight.busiest);
      lines.push(`  ${sky}: then the rest card; the busiest frame of the flight drew ${b ? `${b.calls} draw calls, ${b.triangles} triangles, ${b.points} points` : '(not measured)'}`);
    }
    problems.push(...skyProblems(name, flown, s.finished));
    // Home, then the hub's moon button, then My sky with the constellations these sessions earned (issue #117).
    sky = 'my-sky';
    await page.click('.rest-actions:not(.hidden) .icon-btn', { timeout: STEP_MS * 2 });
    await page.waitForSelector('.hub .my-sky-btn', { timeout: STEP_MS });
    await check('hub', { view: '.hub', controls: { back: '.hub .topbar .icon-btn', moon: '.hub .topbar .my-sky-btn', repeat: '.hub .topbar .repeat' } });
    await checkHub('rex-again');
    await page.click('.hub .my-sky-btn');
    await page.waitForSelector('.my-sky .sky-shape', { timeout: STEP_MS });
    await page.waitForTimeout(700);
    await check('my sky', { view: '.screen.my-sky', controls: { home: '.my-sky .topbar .icon-btn', repeat: '.my-sky .topbar .repeat' } });
    const shapes = await page.$$eval('.my-sky .sky-shape', (els) => els.length);
    if (shapes !== opts.sessions) problems.push(`${name} my sky: ${shapes} constellations after ${opts.sessions} sessions`);
    // Each place in turn, brought to the screen: its pictures stand clear of the top bar and the arrows, and the tiger clear of the arrows (Interpretation 80).
    for (const place of await page.$$eval('.my-sky .sky-place', (els) => els.map((e) => ({ id: e.dataset.place, lit: e.classList.contains('lit') })))) {
      await page.$eval(`.my-sky .sky-place[data-place="${place.id}"]`, (e) => e.parentElement.scrollTo({ left: e.offsetLeft, behavior: 'instant' }));
      await page.waitForTimeout(1100);
      const here = `.my-sky .sky-place[data-place="${place.id}"]`;
      await checkBoxes(`my sky, ${place.id}`, {
        pieces: { land: `${here} .sky-land`, ...(place.lit ? { constellation: `${here} .constellation *each` } : {}) },
        controls: { home: '.my-sky .topbar .icon-btn', 'name tag': '.my-sky .topbar .who', repeat: '.my-sky .topbar .repeat' },
      });
      await checkBoxes(`my sky, ${place.id}, in its field`, {
        pieces: { tiger: '.my-sky .sky-tiger', ...(place.lit ? { constellation: `${here} .constellation *each` } : {}) },
        controls: { 'left arrow': '.my-sky .sky-arrow.left:not([hidden])', 'right arrow': '.my-sky .sky-arrow.right:not([hidden])' },
      });
    }
  } catch (e) {
    if (!(e instanceof HubOnly)) {
      problems.push(`${name}: ${String(e.message ?? e).split('\n')[0]}`);
      await shot('stopped').catch(() => undefined);
    }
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
    if (opts.hubOnly) console.log(`The hubs only, at ${all.length} screens:`);
    else console.log(`The flight, at ${all.length} screens, ${opts.sessions} session${opts.sessions > 1 ? 's' : ''} in a row at each:`);
    // Most of a screen's time is the app's own waits, so more are played at once than there are CPUs; two when each
    // draws every pixel for its screenshots, which is heavy in software.
    const results = all.map(() => null);
    let next = 0;
    const play = async () => {
      while (next < all.length) {
        const i = next++;
        results[i] = await checkOnce(browser, url, all[i], opts);
      }
    };
    await Promise.all(Array.from({ length: opts.shots ? 2 : AT_ONCE }, play));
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
