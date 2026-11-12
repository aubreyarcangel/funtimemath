#!/usr/bin/env node
/**
 * Measures the real app in Chromium at the four iPad sizes, through the states
 * of one fixed question per skill, and reports boxes and problems; with --base,
 * compares another git ref against the working tree. See docs/agents/measuring.md
 * and `npm run measure -- --help`.
 *
 * Needs the globally installed Playwright and its Chromium; they are not a
 * dependency of the app, and CI does not run this.
 */
import { execFileSync, execSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONTROLS, GAME_BOXES, KEYS, SKILL_GAMES } from './games.js';
import {
  USAGE,
  checkShotsDir,
  classifyProblems,
  derived,
  diffRuns,
  fmtBox,
  fmtNum,
  jobId,
  parseArgs,
  planJobs,
  screenProblems,
  selectorsFor,
  sheetRows,
  sizeKey,
  stateName,
  textTable,
  unsteady,
} from './lib.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const HARNESS = ['harness.html', 'harness.ts'];
/** Longest wait on the Node side for the page's next state; the page gives up on its own after 20 s. */
const NEXT_MS = 45000;

/** A mistake in how the script was called, or a setup it cannot run on: one sentence, exit code 2. */
class UsageError extends Error {}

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

const git = (args, cwd = ROOT) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

const freePort = () =>
  new Promise((resolve, reject) => {
    const s = net.createServer();
    s.on('error', reject);
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });

/** Vite, serving one checkout on a port of its own, with its own cache (removed by `cleanups`). */
async function serve(root, cleanups) {
  const { createServer } = await import('vite');
  const port = await freePort();
  const config = path.join(root, 'vite.config.ts');
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), 'measure-vite-'));
  cleanups.push(() => fs.rmSync(cacheDir, { recursive: true, force: true }));
  const server = await createServer({
    root,
    configFile: fs.existsSync(config) ? config : false,
    cacheDir,
    logLevel: 'silent', // what goes wrong in the page is collected from the page itself
    clearScreen: false,
    server: { host: '127.0.0.1', port, strictPort: true, hmr: false, watch: null },
  });
  cleanups.push(() => server.close());
  await server.listen();
  return { url: `http://127.0.0.1:${port}` };
}

/**
 * A temporary git worktree of `ref`, with this checkout's node_modules and harness.
 * Its removal is registered in `cleanups` before anything is put in it.
 */
function baseTree(ref, cleanups) {
  let sha;
  try {
    sha = git(['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]).trim();
  } catch {
    throw new UsageError(`--base ${ref} is not a commit in this repository.`);
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'measure-base-'));
  cleanups.push(() => {
    try {
      git(['worktree', 'remove', '--force', dir]);
    } catch {
      // not added, or already gone: remove what is left and forget it
    }
    fs.rmSync(dir, { recursive: true, force: true });
    try {
      git(['worktree', 'prune']);
    } catch {
      // nothing to prune
    }
  });
  git(['worktree', 'add', '--detach', '--quiet', dir, sha]);
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'), 'dir');
  fs.mkdirSync(path.join(dir, 'tools/measure'), { recursive: true });
  for (const f of HARNESS) fs.copyFileSync(path.join(HERE, f), path.join(dir, 'tools/measure', f));
  return { dir, sha };
}

/** What this checkout is, for the report: its branch (or commit), and whether it has changes not committed. */
function describeCheckout() {
  try {
    const branch = git(['rev-parse', '--abbrev-ref', 'HEAD']).trim();
    const name = branch === 'HEAD' ? git(['rev-parse', '--short', 'HEAD']).trim() : branch;
    const dirty = git(['status', '--porcelain']).trim() !== '';
    return `this checkout (${name}${dirty ? ', with changes not committed' : ''})`;
  } catch {
    return 'this checkout';
  }
}

/** Runs in the page: the boxes, keys and counter of the screen as it is now. Self-contained (it is serialised). */
function measurePage(sel) {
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
  let counter = null;
  for (const c of document.querySelectorAll(sel.counter)) {
    const r = c.getBoundingClientRect();
    if (r.width > 0) {
      counter = r2(r.width);
      break;
    }
  }
  return { viewport: { w: innerWidth, h: innerHeight }, boxes, keys, controls, counter };
}

const shotName = (j, state) => `${j.skill}/${j.scenario.name}-${sizeKey(j.size)}-i${j.inset}-${j.world}-${state}.png`;

/** Opens one page and walks one question through its states, measuring each. */
async function measureJob(browser, server, label, j, shots) {
  const ctx = await browser.newContext({ viewport: { width: j.size.w, height: j.size.h }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  const errors = [];
  const screens = [];
  const problems = [];
  try {
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    const params = new URLSearchParams({
      world: j.world,
      skill: j.skill,
      stage: j.stage,
      fact: JSON.stringify(j.scenario.fact),
      wrong: j.scenario.wrong,
      inset: String(j.inset),
    });
    await page.goto(`${server.url}/tools/measure/harness.html?${params}`);
    await page.waitForFunction(() => window.__measure && (window.__measure.ready || window.__measure.error), null, { timeout: 20000 }).catch(() => {
      throw new Error(`the harness did not start within 20 s${errors.length ? `: ${errors[0]}` : ''}`);
    });
    const failed = await page.evaluate(() => window.__measure.error);
    if (failed) throw new Error(failed);
    const sel = { ...selectorsFor(j.game), keys: KEYS, controls: CONTROLS };
    for (;;) {
      const reached = await within(
        page.evaluate(() => window.__measure.next()),
        NEXT_MS,
        `the state after ${screens.at(-1)?.state ?? 'the start'}`,
      );
      if (reached.kind === 'done') break;
      const state = stateName(reached, GAME_BOXES[j.game].parts);
      const m = await page.evaluate(measurePage, sel);
      const screen = { id: `${jobId(j)}|${state}`, job: jobId(j), skill: j.skill, scenario: j.scenario.name, size: sizeKey(j.size), inset: j.inset, world: j.world, state, ...m };
      screen.derived = derived(screen, j.game);
      screen.problems = screenProblems(screen);
      if (shots) await page.screenshot({ path: path.join(shots, label, shotName(j, state)) });
      screens.push(screen);
      if (reached.kind === 'celebration') break;
    }
  } catch (e) {
    // Keep what was measured; the state that was not reached is a problem of its own.
    const after = screens.at(-1)?.state ?? 'the start';
    problems.push({ id: jobId(j), rule: 'state not reached', what: `after ${after}`, detail: String(e.message ?? e).split('\n')[0] });
  } finally {
    await ctx.close().catch(() => {});
  }
  problems.push(...unsteady(screens, GAME_BOXES[j.game].steady).map((p) => ({ ...p, id: jobId(j) })));
  for (const e of errors) problems.push({ id: jobId(j), rule: 'page error', what: 'page', detail: e });
  return { screens, problems };
}

async function pool(items, n, fn) {
  let next = 0;
  const work = async () => {
    while (next < items.length) {
      const i = next++;
      await fn(items[i], i);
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
    const rows = [];
    for (const s of run.screens.filter((x) => x.skill === skill && x.world === world && x.state === 'asked')) {
      const cel = run.screens.find((x) => x.job === s.job && x.state === 'celebration');
      const counters = [...new Set(run.screens.filter((x) => x.skill === skill && x.size === s.size && x.inset === s.inset && x.counter !== null).map((x) => fmtNum(x.counter)))];
      rows.push([`${s.size} i${s.inset} ${s.scenario}`, counters.join('/'), ...names.map((n) => fmtBox(s.boxes[n])), fmtNum(s.derived.smallestKey), fmtBox(cel?.boxes.celebration)]);
    }
    console.log(`\n${skill} (${world}, asked)`);
    console.log(textTable(['size', 'counter', ...names, 'smallest key', 'celebration'], rows));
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
  // Undone in reverse order on every way out: a normal end, an error, SIGINT or SIGTERM.
  const cleanups = [];
  let cleaning = null;
  const cleanup = () =>
    (cleaning ??= (async () => {
      while (cleanups.length) {
        try {
          await cleanups.pop()();
        } catch {
          // carry on with the rest
        }
      }
    })());
  const SIGNALS = { SIGINT: 130, SIGTERM: 143, SIGHUP: 129 };
  const onSignal = (signal) => void cleanup().then(() => process.exit(SIGNALS[signal]));
  // Vite's dev server adds handlers that exit at once, before the temporary worktree is removed:
  // after each thing that may add one, only this script's handler is kept.
  const ownSignals = () => {
    for (const signal of Object.keys(SIGNALS)) {
      for (const l of process.listeners(signal)) if (l !== onSignal) process.removeListener(signal, l);
      if (!process.listeners(signal).includes(onSignal)) process.on(signal, onSignal);
    }
  };
  ownSignals();
  try {
    const trees = [{ label: 'branch', root: ROOT, ref: describeCheckout() }];
    if (opts.base) {
      const base = baseTree(opts.base, cleanups);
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
    // The first question on each side first: if the branch reaches a state there and base reaches none,
    // the harness cannot run on base (its seams differ), and nothing else is worth measuring.
    const [first, ...rest] = jobs;
    const firsts = [];
    for (const t of trees) {
      const r = await measureJob(browser, t.server, t.label, first, shots);
      record(t, r);
      firsts.push(r);
    }
    if (opts.base && firsts[0].screens.length === 0 && firsts[1].screens.length > 0) {
      const why = firsts[0].problems[0]?.detail ?? 'no state reached';
      throw new UsageError(`The measuring harness cannot run on ${trees[0].ref} (${why}); choose a later --base.`);
    }
    const work = trees.flatMap((t) => rest.map((j) => ({ t, j })));
    let done = trees.length;
    const total = trees.length * jobs.length;
    await pool(work, concurrency, async ({ t, j }) => {
      record(t, await measureJob(browser, t.server, t.label, j, shots));
      done++;
      if (process.stderr.isTTY) process.stderr.write(`\r${done}/${total} questions measured`);
    });
    if (process.stderr.isTTY) process.stderr.write('\n');
    // By question; within one, the states stay in the order they were reached (the sort is stable).
    const order = (a, b) => (a.job < b.job ? -1 : a.job > b.job ? 1 : 0);
    for (const t of trees) t.run.screens.sort(order);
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
    out.wallSeconds = wall;
    if (opts.json) fs.writeFileSync(opts.json, JSON.stringify(out, null, 1));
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
