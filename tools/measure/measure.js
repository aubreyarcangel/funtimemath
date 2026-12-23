#!/usr/bin/env node
/**
 * Measures the real app in Chromium at the four iPad sizes (or the four phone
 * sizes), at one stage or more, through the states of one fixed question per
 * skill, and reports boxes and problems; with --base,
 * compares another git ref against the working tree. See docs/agents/measuring.md
 * and `npm run measure -- --help`.
 *
 * Needs Playwright and its Chromium (installed globally); they are not a
 * dependency of the app. CI installs them for the long proofs (.github/workflows/ci.yml).
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { CONTROLS, GAME_BOXES, KEYS, KNOWN_SMALL, SKILL_GAMES } from './games.js';
import {
  USAGE,
  checkShotsDir,
  classifyProblems,
  counterSizes,
  derived,
  diffRuns,
  fmtBox,
  fmtNum,
  jobId,
  knownSmall,
  knownSmallLine,
  parseArgs,
  planJobs,
  questionsOf,
  screenOrder,
  screenProblems,
  selectorsFor,
  sheetRows,
  skippedLine,
  skippedStages,
  sizeKey,
  stateName,
  textTable,
  unsteady,
} from './lib.js';
import { ROOT, UsageError, baseTree, describeCheckout, exitCleanly, git } from './tree.js';

const HARNESS = ['tools/measure/harness.html', 'tools/measure/harness.ts'];
/** Longest real wait for the page's next state; the page gives up on its own after 20 s by its own clock. */
const NEXT_MS = 45000;

/** Resolves as `p` does, or rejects after `ms` with `what` in the message. */
function within(p, ms, what) {
  let timer;
  const late = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${what} took longer than ${ms / 1000} s`)), ms);
  });
  return Promise.race([p, late]).finally(() => clearTimeout(timer));
}

function loadPlaywright() {
  const attempts = [
    () => createRequire(import.meta.url)('playwright'),
    () => {
      const global = execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
      return createRequire(path.join(global, 'noop.js'))('playwright');
    },
  ];
  for (const attempt of attempts) {
    try {
      return attempt();
    } catch {
      // try the next place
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

/**
 * The harness of one checkout, built once by Vite into a folder of its own (removed by `cleanups`) and served from
 * it on a port of its own: a page then loads two or three files, not every module of the app.
 */
async function serve(root, cleanups) {
  const { build, preview } = await import('vite');
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'measure-build-'));
  cleanups.push(() => fs.rmSync(outDir, { recursive: true, force: true }));
  const common = { root, configFile: false, logLevel: 'silent', clearScreen: false };
  await build({
    ...common,
    build: { outDir, emptyOutDir: true, copyPublicDir: false, minify: false, cssMinify: false, target: 'esnext', reportCompressedSize: false, rolldownOptions: { input: path.join(root, 'tools/measure/harness.html') } },
  });
  // The page the questions are measured in, each in a frame of its own (measureQuestion).
  fs.writeFileSync(path.join(outDir, 'frames.html'), '<!doctype html><title>frames</title><style>body { margin: 0 } iframe { border: 0; display: block }</style><script>const measurePage = ' + measurePage.toString() + '</script>');
  const server = await preview({ ...common, build: { outDir }, preview: { host: '127.0.0.1', port: await freePort(), strictPort: true } });
  cleanups.push(() => server.close());
  return { url: server.resolvedUrls.local[0].replace(/\/$/, '') };
}

/** Runs in the page: the boxes, keys and counters of the screen in `win` as it is now. Self-contained (it is serialised). */
function measurePage(sel, win = window) {
  const { document, innerWidth, innerHeight } = win;
  const getComputedStyle = win.getComputedStyle.bind(win);
  const r2 = (n) => Math.round(n * 100) / 100;
  const first = (s) => {
    for (const one of [].concat(s ?? [])) {
      const e = document.querySelector(one);
      if (e) return e;
    }
    return null;
  };
  const box = (e) => {
    if (!e) return null;
    const r = e.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return null;
    return { x: r2(r.x), y: r2(r.y), w: r2(r.width), h: r2(r.height) };
  };
  // A lane is drawn as the box's ::before: its box from the element's and the pseudo-element's insets.
  const lane = (e) => {
    if (!e) return null;
    const cs = getComputedStyle(e, '::before');
    if (cs.content === 'none' || cs.content === 'normal' || cs.display === 'none') return null;
    const r = e.getBoundingClientRect();
    const [l, rt, t, b] = [cs.left, cs.right, cs.top, cs.bottom].map((v) => parseFloat(v));
    if ([l, rt, t, b].some((v) => Number.isNaN(v))) return null;
    return { x: r2(r.x + l), y: r2(r.y + t), w: r2(r.width - l - rt), h: r2(r.height - t - b) };
  };
  const boxes = {};
  for (const [name, s] of Object.entries(sel.boxes)) {
    const b = box(first(s));
    if (b) boxes[name] = b;
  }
  for (const [name, s] of Object.entries(sel.lanes)) {
    const b = lane(first(s));
    if (b) boxes[name] = b;
  }
  const keys = [];
  for (const k of document.querySelectorAll(sel.keys)) {
    const b = box(k);
    if (b && getComputedStyle(k).visibility !== 'hidden') keys.push({ key: k.dataset.value ?? `${k.dataset.row}:${k.dataset.key}`, ...b });
  }
  const controls = [];
  for (const c of document.querySelectorAll(sel.controls)) {
    const b = box(c);
    if (b) controls.push({ name: c.getAttribute('aria-label') || c.className.split(' ')[0] || c.tagName.toLowerCase(), ...b });
  }
  // Every counter drawn, in order (counterSizes in lib.js picks from them).
  const cells = (sel.counter ? [...document.querySelectorAll(sel.counter)] : []).map((c) => ({ width: r2(c.getBoundingClientRect().width), smallTen: Boolean(sel.smallTen && c.closest(sel.smallTen)) }));
  // A line that never wraps can run out of its box with every box in place, so its text is measured too.
  const cutText = sel.text ? [...document.querySelectorAll(sel.text)].filter((e) => e.scrollWidth > e.clientWidth).map((e) => ({ text: e.textContent, by: e.scrollWidth - e.clientWidth })) : [];
  return { viewport: { w: innerWidth, h: innerHeight }, boxes, keys, controls, cells, ...(cutText.length > 0 ? { cutText } : {}) };
}

const shotName = (j, state) => `${j.skill}/${j.question}-${sizeKey(j.size)}-i${j.inset}-${j.world}-${state}.png`;

/** The harness's address for one question. */
function harnessUrl(server, j, inset) {
  const params = new URLSearchParams({ world: j.world, skill: j.skill, stage: j.stage, fact: JSON.stringify(j.scenario.fact), wrong: j.scenario.wrong, inset: String(inset) });
  return `${server.url}/tools/measure/harness.html?${params}`;
}

/** One state of one question as measured (what measurePage gave), as a screen of the report with its problems. */
function screenOf(j, state, { cells, ...m }, sel) {
  // Only where the game draws small tens is a small ten's counter reported, so every other screen is as it was.
  Object.assign(m, counterSizes(cells, Boolean(sel.smallTen)));
  const screen = { id: `${jobId(j)}|${state}`, job: jobId(j), skill: j.skill, stage: j.stage, scenario: j.question, size: sizeKey(j.size), inset: j.inset, world: j.world, state, ...m };
  screen.derived = derived(screen, j.game);
  screen.problems = screenProblems(screen);
  return screen;
}

/** What one question gave at one size: its screens, and its own problems (boxes that move, errors, a state not reached). */
function resultOf(j, screens, failed, errors) {
  const problems = [];
  const id = jobId(j);
  if (failed) problems.push({ id, rule: 'state not reached', what: `after ${screens.at(-1)?.state ?? 'the start'}`, detail: failed.split('\n')[0] });
  problems.push(...unsteady(screens, GAME_BOXES[j.game].steady).map((p) => ({ ...p, id })));
  for (const e of errors) problems.push({ id, rule: 'page error', what: 'page', detail: e });
  return { screens, problems };
}

/**
 * Runs in the page: walks one question in a frame, and measures each state at every place (a size and an inset) by
 * giving the frame that size, all in one task, so the app sees no turn. That is what a page opened at that size
 * would show, unless the app draws by the size itself: a place that answers any media query the app has asked
 * otherwise than the frame's own is left for a walk of its own at that size, and all are when the app reads or watches its
 * size (harness.html, `answers`). Self-contained (it is serialised), but for measurePage, which frames.html holds.
 */
async function walkInFrame({ url, places, sel, ms }) {
  const out = places.map(() => ({ states: [], failed: null }));
  const within = (p) => {
    let timer;
    const late = new Promise((_, reject) => (timer = setTimeout(() => reject(new Error(`the next state took longer than ${ms / 1000} s`)), ms)));
    return Promise.race([p, late]).finally(() => clearTimeout(timer));
  };
  let left = places.map((_, i) => i);
  while (left.length > 0) {
    const own = left[0];
    let shared = left;
    const frame = document.createElement('iframe');
    let inset = null;
    const place = (i) => {
      frame.style.width = `${places[i].w}px`;
      frame.style.height = `${places[i].h}px`;
      if (inset) inset.textContent = places[i].inset > 0 ? `:root { --pad-b: ${places[i].inset}px !important; }` : '';
    };
    place(own);
    frame.src = url;
    const loaded = new Promise((resolve) => (frame.onload = resolve));
    document.body.append(frame);
    try {
      await within(loaded);
      const win = frame.contentWindow;
      if (!win.__measure) throw new Error('the harness did not start');
      inset = win.document.head.appendChild(win.document.createElement('style'));
      place(own);
      await within(win.__measure.started);
      for (;;) {
        const reached = await within(win.__measure.next());
        if (reached.kind === 'done') break;
        const answers = win.__clock.answers();
        shared = shared.filter((i) => {
          place(i);
          if (i !== own && (answers === null || win.__clock.answers() !== answers)) return false;
          out[i].states.push({ reached, seen: measurePage(sel, win) });
          return true;
        });
        place(own);
        if (reached.kind === 'celebration') break;
      }
    } catch (e) {
      for (const i of shared) out[i].failed = String(e?.message ?? e);
    }
    frame.remove();
    left = left.filter((i) => !shared.includes(i));
    for (const i of left) out[i].states = [];
  }
  return out;
}

/** One question in one world, measured at every size and inset of `jobs` (planJobs, grouped by questionsOf). */
async function measureQuestion(page, server, jobs) {
  const [j] = jobs;
  const sel = { ...selectorsFor(j.game), keys: KEYS, controls: CONTROLS };
  const errors = [];
  const onError = (e) => errors.push(e.message);
  const onConsole = (m) => m.type() === 'error' && errors.push(m.text());
  page.on('pageerror', onError);
  page.on('console', onConsole);
  try {
    const places = jobs.map((x) => ({ w: x.size.w, h: x.size.h, inset: x.inset }));
    const walked = await page.evaluate(walkInFrame, { url: harnessUrl(server, j, 0), places, sel, ms: NEXT_MS });
    // An error is reported at every size of the question: it is the question's, whichever size it was walked at.
    return jobs.map((x, i) => resultOf(x, walked[i].states.map(({ reached, seen }) => screenOf(x, stateName(reached, GAME_BOXES[x.game].parts), seen, sel)), walked[i].failed, errors));
  } catch (e) {
    return jobs.map((x) => resultOf(x, [], String(e.message ?? e), errors));
  } finally {
    page.off('pageerror', onError);
    page.off('console', onConsole);
  }
}

/** Opens one page at one size and walks one question through its states, measuring each: with --shots or --separate. */
async function measureJob(browser, server, label, j, shots) {
  const ctx = await browser.newContext({ viewport: { width: j.size.w, height: j.size.h }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  const errors = [];
  const screens = [];
  let failed = null;
  try {
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto(harnessUrl(server, j, j.inset));
    await within(page.evaluate(() => window.__measure.started), NEXT_MS, 'the harness to start');
    const sel = { ...selectorsFor(j.game), keys: KEYS, controls: CONTROLS };
    for (;;) {
      const reached = await within(
        page.evaluate(() => window.__measure.next()),
        NEXT_MS,
        `the state after ${screens.at(-1)?.state ?? 'the start'}`,
      );
      if (reached.kind === 'done') break;
      const state = stateName(reached, GAME_BOXES[j.game].parts);
      screens.push(screenOf(j, state, await page.evaluate(measurePage, sel), sel));
      if (shots) await page.screenshot({ path: path.join(shots, label, shotName(j, state)) });
      if (reached.kind === 'celebration') break;
    }
  } catch (e) {
    // Keep what was measured; the state that was not reached is a problem of its own.
    failed = String(e.message ?? e);
  } finally {
    await ctx.close().catch(() => {});
  }
  return resultOf(j, screens, failed, errors);
}

async function pool(items, n, fn) {
  let next = 0;
  const work = async (_, worker) => {
    while (next < items.length) {
      const i = next++;
      await fn(items[i], i, worker);
    }
  };
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, work));
}

/** Every problem of a run: each screen's, and each question's. */
function problemsOf(run) {
  return [...run.screens.flatMap((s) => s.problems.map((p) => ({ ...p, id: s.id }))), ...run.problems];
}

function printProblems(title, problems) {
  if (problems.length === 0) return console.log(`\n${title}: none`);
  console.log(`\n${title}: ${problems.length}`);
  console.log(textTable(['screen', 'problem', 'box', 'detail'], problems.map((p) => [p.id, p.rule, p.what, p.detail])));
}

/** One table per skill: a row per size and inset (first world, the question asked, and its celebration). */
function printSummary(run, skills) {
  for (const skill of skills) {
    const any = run.screens.find((s) => s.skill === skill);
    if (!any) continue;
    const world = any.world;
    const names = Object.keys({ ...selectorsFor(SKILL_GAMES[skill]).boxes, ...selectorsFor(SKILL_GAMES[skill]).lanes }).filter((n) => !['topbar', 'character', 'celebration'].includes(n));
    // A small ten's counter gets a column where the skill's pictures draw small tens.
    const smallTens = run.screens.some((x) => x.skill === skill && typeof x.smallTenCounter === 'number');
    const rows = [];
    for (const s of run.screens.filter((x) => x.skill === skill && x.world === world && x.state === 'asked')) {
      const cel = run.screens.find((x) => x.job === s.job && x.state === 'celebration');
      const same = run.screens.filter((x) => x.skill === skill && x.stage === s.stage && x.size === s.size && x.inset === s.inset);
      const sizes = (k) => [...new Set(same.filter((x) => x[k] !== null && x[k] !== undefined).map((x) => fmtNum(x[k])))].join('/');
      rows.push([`${s.size} i${s.inset} ${s.scenario}`, sizes('counter'), ...(smallTens ? [sizes('smallTenCounter')] : []), ...names.map((n) => fmtBox(s.boxes[n])), fmtNum(s.derived.smallestKey), fmtBox(cel?.boxes.celebration)]);
    }
    console.log(`\n${skill} (${world}, asked)`);
    console.log(textTable(['size', 'counter', ...(smallTens ? ['small ten'] : []), ...names, 'smallest key', 'celebration'], rows));
  }
}

/** Every screen's boxes: one block per question, a column per state; "=" where a box is as in the column before. */
function printTable(run) {
  const jobs = [...new Set(run.screens.map((s) => s.job))];
  for (const job of jobs) {
    const states = run.screens.filter((s) => s.job === job);
    const names = [...new Set(states.flatMap((s) => Object.keys(s.boxes)))];
    const rows = names.map((n) => [n, ...states.map((s, i) => (i > 0 && fmtBox(s.boxes[n]) === fmtBox(states[i - 1].boxes[n]) ? '=' : fmtBox(s.boxes[n])))]);
    rows.push(['counter', ...states.map((s) => fmtNum(s.counter))]);
    if (states.some((s) => typeof s.smallTenCounter === 'number')) rows.push(['small ten counter', ...states.map((s) => fmtNum(s.smallTenCounter))]);
    for (const k of [...new Set(states.flatMap((s) => Object.keys(s.derived)))]) rows.push([k, ...states.map((s) => fmtNum(s.derived[k]))]);
    console.log(`\n${job}`);
    console.log(textTable(['box', ...states.map((s) => s.state)], rows));
  }
}

/** Differences, with the states (and worlds) that share each one folded together. */
function printDiffs(diffs) {
  if (diffs.length === 0) return console.log('\nDifferences: none');
  const groups = new Map();
  for (const d of diffs) {
    const [skill, scenario, size, inset, world, state] = d.id.split('|');
    const key = [skill, scenario, size, inset, d.what, d.base, d.branch].join('|');
    const g = groups.get(key) ?? { skill, scenario, size, inset, what: d.what, base: d.base, branch: d.branch, worlds: new Set(), states: new Set() };
    g.worlds.add(world);
    if (state) g.states.add(state);
    groups.set(key, g);
  }
  console.log(`\nDifferences: ${diffs.length} (${groups.size} after folding states and worlds)`);
  console.log(
    textTable(
      ['skill', 'question', 'size', 'inset', 'box', 'base', 'branch', 'worlds', 'states'],
      [...groups.values()].map((g) => [g.skill, g.scenario, g.size, g.inset, g.what, g.base, g.branch, [...g.worlds].join(','), [...g.states].join(',')]),
    ),
  );
}

/**
 * One contact sheet per skill: each screen of the first world reached on either side,
 * base on the left and the branch on the right; an empty cell where one side did not reach it.
 */
async function contactSheets(browser, shots, labels, runs) {
  const all = runs.flat();
  for (const skill of [...new Set(all.map((s) => s.skill))]) {
    const world = all.find((x) => x.skill === skill).world;
    const rows = sheetRows(runs.map((r) => r.filter((s) => s.skill === skill && s.world === world))).map((s) => {
      const file = `${skill}/${s.scenario}-${s.size}-i${s.inset}-${s.world}-${s.state}.png`;
      const cells = labels.map((l) => {
        const p = path.join(shots, l, file);
        return `<td>${fs.existsSync(p) ? `<img src="${l}/${file}">` : 'not reached'}</td>`;
      });
      return `<tr><th>${s.scenario}<br>${s.size} inset ${s.inset}<br>${s.state}</th>${cells.join('')}</tr>`;
    });
    const html = `<!doctype html><meta charset="utf-8"><style>
      body { margin: 0; padding: 16px; font: 16px system-ui, sans-serif; background: #fff; }
      th { text-align: left; vertical-align: top; padding: 6px 12px 6px 0; width: 150px; }
      td { padding: 6px; vertical-align: top; } img { width: 560px; border: 1px solid #999; display: block; }
      </style><h1>${skill}: ${labels.join(' left, ')}${labels.length > 1 ? ' right' : ''}</h1>
      <table><tr><th></th>${labels.map((l) => `<th>${l}</th>`).join('')}</tr>${rows.join('')}</table>`;
    const file = path.join(shots, `sheet-${skill}.html`);
    fs.writeFileSync(file, html);
    const ctx = await browser.newContext({ viewport: { width: 200 + labels.length * 590, height: 600 } });
    const page = await ctx.newPage();
    await page.goto(`file://${file}`);
    await page.waitForLoadState('load');
    await page.screenshot({ path: path.join(shots, `sheet-${skill}.png`), fullPage: true });
    await ctx.close();
    fs.unlinkSync(file);
  }
}

const gitIgnores = (file) => {
  try {
    git(['check-ignore', '-q', '--no-index', file]);
    return true;
  } catch {
    return false;
  }
};

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (e) {
    console.error(e.message);
    return 2;
  }
  if (opts.help) {
    console.log(USAGE);
    return 0;
  }
  const playwright = loadPlaywright();
  if (!playwright) {
    console.error('Playwright was not found: this script needs the globally installed playwright package and its Chromium (npm root -g), which the app itself does not depend on.');
    return 2;
  }
  for (const w of opts.warnings) console.error(w);
  const started = Date.now();
  let shots;
  try {
    shots = opts.shots ? checkShotsDir(opts.shots, ROOT, gitIgnores, process.cwd()) : null;
  } catch (e) {
    console.error(e.message);
    return 2;
  }
  const jobs = planJobs(opts);
  const skipped = skippedLine(skippedStages(opts));
  // Undone in reverse order on every way out: a normal end, an error, SIGINT or SIGTERM.
  const { cleanups, cleanup, ownSignals } = exitCleanly();
  try {
    const trees = [{ label: 'branch', root: ROOT, ref: describeCheckout() }];
    if (opts.base) {
      const base = baseTree(opts.base, cleanups, { prefix: 'measure-base-', copy: HARNESS });
      trees.unshift({ label: 'base', root: base.dir, ref: `${opts.base} (${base.sha.slice(0, 7)})` });
    }
    for (const t of trees) {
      t.server = await serve(t.root, cleanups);
      ownSignals();
      t.run = { screens: [], problems: [] };
      if (shots) for (const skill of opts.skills) fs.mkdirSync(path.join(shots, t.label, skill), { recursive: true });
    }
    // Playwright's own signal handlers would end the process before the cleanup above has run.
    const browser = await playwright.chromium.launch({ handleSIGINT: false, handleSIGTERM: false, handleSIGHUP: false });
    cleanups.push(() => within(browser.close(), 10000, 'closing the browser'));
    ownSignals();
    const concurrency = opts.jobs ?? Math.max(1, Math.min(4, os.cpus().length));
    const record = (t, r) => {
      t.run.screens.push(...r.screens);
      t.run.problems.push(...r.problems);
    };
    // One page a question and size with --shots or --separate; else one walk a question for all its sizes.
    const separate = Boolean(shots) || opts.separate;
    const units = separate ? jobs.map((j) => [j]) : questionsOf(jobs);
    const pages = [];
    const newPage = async () => {
      const ctx = await browser.newContext({ viewport: { width: 1200, height: 1200 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
      return ctx.newPage();
    };
    const measure = async (t, unit, worker) => {
      if (separate) return record(t, await measureJob(browser, t.server, t.label, unit[0], shots));
      const page = (pages[worker] ??= await newPage());
      // A page of the build measured, so its frames are its own and can be read.
      if (!page.url().startsWith(t.server.url)) await page.goto(`${t.server.url}/frames.html`);
      for (const r of await measureQuestion(page, t.server, unit)) record(t, r);
    };
    // The first question on each side first: if the branch reaches a state there and base reaches none,
    // the harness cannot run on base (its seams differ), and nothing else is worth measuring.
    const [first, ...rest] = units;
    for (const t of trees) await measure(t, first, 0);
    if (opts.base && trees[0].run.screens.length === 0 && trees[1].run.screens.length > 0) {
      const why = trees[0].run.problems[0]?.detail ?? 'no state reached';
      throw new UsageError(`The measuring harness cannot run on ${trees[0].ref} (${why}); choose a later --base.`);
    }
    const work = trees.flatMap((t) => rest.map((unit) => ({ t, unit })));
    let done = trees.length * first.length;
    const total = trees.length * jobs.length;
    await pool(work, concurrency, async ({ t, unit }, _, worker) => {
      await measure(t, unit, worker);
      done += unit.length;
      if (process.stderr.isTTY) process.stderr.write(`\r${done}/${total} questions measured`);
    });
    if (process.stderr.isTTY) process.stderr.write('\n');
    for (const t of trees) {
      t.run.screens.sort(screenOrder);
      // The known small screens come off the problems; a listed one no longer small becomes one.
      const k = knownSmall(t.run.screens, KNOWN_SMALL);
      t.run.screens = k.screens;
      t.run.problems.push(...k.stale);
      t.listed = k.listed;
    }
    if (shots) await contactSheets(browser, shots, trees.map((t) => t.label), trees.map((t) => t.run.screens));

    const branch = trees.at(-1);
    const branchProblems = problemsOf(branch.run);
    let failing = branchProblems;
    const out = { options: { ...opts, sizes: opts.sizes.map(sizeKey) }, trees: trees.map((t) => ({ label: t.label, ref: t.ref })), runs: {} };
    for (const t of trees) out.runs[t.label] = { screens: t.run.screens, problems: problemsOf(t.run) };
    let diffs = [];
    if (opts.base) {
      const base = trees[0];
      diffs = diffRuns(base.run.screens, branch.run.screens, opts.tolerance);
      out.diffs = diffs;
      const { fresh, already } = classifyProblems(problemsOf(base.run), branchProblems);
      failing = fresh;
      out.newProblems = fresh;
      console.log(`Base ${base.ref} against ${branch.ref}, tolerance ${opts.tolerance} px.`);
      printDiffs(diffs);
      printProblems('Problems already on base (they do not fail the run)', already);
      printProblems('New problems on the branch', fresh);
    } else {
      console.log(`Measured ${branch.ref}.`);
      if (opts.table) printTable(branch.run);
      else printSummary(branch.run, opts.skills);
      printProblems('Problems', branchProblems);
    }
    const wall = (Date.now() - started) / 1000;
    out.skipped = skippedStages(opts);
    out.knownSmall = branch.listed.map(({ ids, ...l }) => ({ ...l, screens: [...ids] }));
    const known = knownSmallLine(branch.listed);
    if (known) console.log(`\n${known}`);
    out.wallSeconds = wall;
    if (opts.json) fs.writeFileSync(opts.json, JSON.stringify(out, null, 1));
    if (skipped) console.log(`\n${skipped}`);
    const screens = trees.reduce((n, t) => n + t.run.screens.length, 0);
    console.log(`\n${screens} screens from ${total} questions in ${wall.toFixed(1)} s${shots ? `; screenshots in ${shots}` : ''}${opts.json ? `; JSON in ${opts.json}` : ''}.`);
    return failing.length > 0 || (opts.failOnDiff && diffs.length > 0) ? 1 : 0;
  } finally {
    await cleanup();
  }
}

main().then(
  (code) => process.exit(code),
  (e) => {
    console.error(e.message ?? e);
    process.exit(e instanceof UsageError ? 2 : 1);
  },
);
