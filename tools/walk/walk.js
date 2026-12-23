#!/usr/bin/env node
/**
 * The identical-pages walk: every question of the eight games (each skill, stage
 * and fact; practice and a check; right, wrong then right, wrong twice) walked
 * through the real session runner, every state drawn by the game's own view on
 * the walk's own small page (page.ts; happy-dom where a view needs more), and its page markup, spoken prompt and maths shown recorded; with
 * --base, the same for another git ref, and every difference reported. See
 * docs/agents/walking.md and `npm run walk -- --help`.
 *
 * Runs in Node: no browser, so it
 * proves what a child sees and hears is the same, not where it sits on the
 * screen (that is `npm run measure`).
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { ROOT, UsageError, baseTree, describeCheckout, exitCleanly } from '../measure/tree.js';
import * as lib from './lib.js';
import { USAGE, diffRecords, excerpt, exitCode, parseArgs, planWalks, report, stepRuleFor, thrownReport, thrownWalks, walkId } from './lib.js';

const WALKER = 'tools/walk/walker.ts';
const PAGE = 'tools/walk/page.ts';
/** Walks between two ends of a task, so happy-dom can let go of the pages drawn (docs/agents/testing.md). */
const PER_TASK = 10;

const hash = (s) => createHash('sha1').update(s).digest('base64url');
const nextTask = () => new Promise((resolve) => setImmediate(resolve));

/** A folder for one Vite server's cache, removed by `cleanups`. */
function cacheDirFor(cleanups) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'walk-vite-'));
  cleanups.push(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

/** The walker of the checkout at `root`, loaded with Vite; the server is closed by `cleanups`. */
async function loadWalker(root, cacheDir, cleanups) {
  const { createServer } = await import('vite');
  const server = await createServer({
    root,
    configFile: false,
    cacheDir,
    appType: 'custom',
    logLevel: 'silent',
    clearScreen: false,
    server: { middlewareMode: true, hmr: false, watch: null },
  });
  cleanups.push(() => server.close());
  return server.ssrLoadModule(`/${WALKER}`);
}

/** What `walker` walks by: the pure parts, and its tree's plan-step rule, or the branch walker's for a tree without a kit. */
const rulesFor = (walker, branch) => ({ ...lib, questionStep: stepRuleFor(walker.questionStep, branch?.questionStep) });

/**
 * What differs between a walk on the walk's own page and the same walk in happy-dom, as one sentence, or null.
 * A walk happy-dom drew already has nothing to compare.
 */
function pageDiffers({ inFull, ...drawn }, full) {
  if (inFull !== undefined || JSON.stringify(drawn) === JSON.stringify(full)) return null;
  const i = full.states.findIndex((s, n) => JSON.stringify(s) !== JSON.stringify(drawn.states[n]));
  const [a, b] = [drawn, full].map((r) => r.states[i]);
  const e = a && b ? excerpt(a.markup, b.markup) : null;
  return `state ${i + 1}: ${e ? `page.ts ${e.base} | happy-dom ${e.branch}` : 'not the same states'}`;
}

/** The record of `walks` by `walker` with `rules`: each state hashed. Calls `progress(n)` every few walks. */
async function walkAll(walker, rules, walks, checkPage, progress) {
  const record = [];
  for (let i = 0; i < walks.length; i++) {
    const w = walks[i];
    const r = walker.walk(w, rules);
    record.push({
      id: walkId(w, r.itemKey),
      game: w.game,
      skill: w.skill,
      stage: w.stage,
      fact: r.itemKey,
      kind: w.kind,
      path: w.path,
      states: r.states.map((s) => ({ name: s.name, markup: hash(s.markup), speech: hash(s.speech), said: s.said, maths: s.maths, answer: s.answer })),
      ...(r.error ? { error: r.error } : {}),
      ...(r.inFull !== undefined ? { inFull: r.inFull } : {}),
      ...(checkPage ? { pageDiffers: pageDiffers(r, walker.walkInFull(w, rules)) } : {}),
    });
    if (i % PER_TASK === PER_TASK - 1) {
      await nextTask();
      progress(PER_TASK);
    }
  }
  progress(walks.length % PER_TASK);
  return record;
}

/**
 * A worker thread: walks the chunks it is sent ({ root, cacheDir, branch: { root, cacheDir }, walks }) with the
 * walker of that checkout (loaded once per checkout; the branch's too when that checkout has no test kit), and
 * posts { progress } and then { record }.
 */
async function workerMain() {
  const walkers = new Map();
  const cleanups = [];
  parentPort.on('message', async (m) => {
    if (m === 'close') {
      for (const c of cleanups.reverse()) await c();
      parentPort.close();
      return;
    }
    try {
      const load = ({ root, cacheDir }) => {
        if (!walkers.has(root)) walkers.set(root, loadWalker(root, cacheDir, cleanups));
        return walkers.get(root);
      };
      const walker = await load(m);
      const rules = rulesFor(walker, walker.questionStep ? null : await load(m.branch));
      const record = await walkAll(walker, rules, m.walks, m.checkPage, (n) => parentPort.postMessage({ progress: n }));
      parentPort.postMessage({ record });
    } catch (e) {
      parentPort.postMessage({ error: String(e?.message ?? e) });
    }
  });
}

/**
 * Every tree's record, the walks split into chunks walked by `jobs` worker threads at once.
 * `progress(n)` is called as walks are done.
 */
async function walkTrees(trees, jobs, checkPage, cleanups, progress) {
  const chunks = [];
  for (const t of trees) {
    t.record = [];
    t.cacheDirs = Array.from({ length: jobs }, () => cacheDirFor(cleanups));
    const size = Math.max(1, Math.ceil(t.walks.length / (jobs * 4)));
    for (let i = 0; i < t.walks.length; i += size) chunks.push({ t, walks: t.walks.slice(i, i + size) });
  }
  const parts = new Map();
  const workers = Array.from({ length: Math.min(jobs, chunks.length) }, (_, n) => {
    const worker = new Worker(new URL(import.meta.url));
    cleanups.push(() => worker.terminate());
    return { worker, n };
  });
  let next = 0;
  await Promise.all(
    workers.map(
      ({ worker, n }) =>
        new Promise((resolve, reject) => {
          const send = () => {
            const c = chunks[next++];
            if (!c) {
              worker.postMessage('close');
              resolve();
              return;
            }
            worker.removeAllListeners('message');
            worker.on('message', (m) => {
              if (m.progress !== undefined) progress(m.progress);
              else if (m.error !== undefined) reject(new Error(m.error));
              else {
                parts.set(c, m.record);
                send();
              }
            });
            const branch = trees.at(-1);
            worker.postMessage({ root: c.t.root, cacheDir: c.t.cacheDirs[n], branch: { root: branch.root, cacheDir: branch.cacheDirs[n] }, walks: c.walks, checkPage });
          };
          worker.on('error', reject);
          send();
        }),
    ),
  );
  for (const c of chunks) c.t.record.push(...parts.get(c));
}

/** Both sides of a difference, where the record holds only hashes: the walk redrawn to that state on each side. */
function detailOf(d, trees, walksById) {
  if (d.what !== 'markup' && d.what !== 'speech') return null;
  const [base, branch] = trees.map((t) => {
    const w = walksById[t.label].get(d.id);
    return w ? t.walker.walk(w, t.rules, d.index + 1).states[d.index] : null;
  });
  if (!base || !branch) return null;
  if (d.what === 'speech' && d.base !== d.branch) return null; // the words differ: they are shown as they are
  const e = d.what === 'markup' ? excerpt(base.markup, branch.markup, 100) : excerpt(base.speech, branch.speech, 60);
  return e && { base: `${d.what === 'markup' ? `at ${e.at}: ` : 'same words, pieces differ: '}${e.base}`, branch: `${d.what === 'markup' ? `at ${e.at}: ` : 'same words, pieces differ: '}${e.branch}` };
}

const count = (n, one, many = `${one}s`) => `${n.toLocaleString('en')} ${n === 1 ? one : many}`;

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
  const started = Date.now();
  const { cleanups, cleanup, ownSignals } = exitCleanly();
  const jobs = opts.jobs ?? Math.max(1, Math.min(4, os.cpus().length));
  try {
    const trees = [{ label: 'branch', root: ROOT, ref: describeCheckout() }];
    if (opts.base) {
      const base = baseTree(opts.base, cleanups, { prefix: 'walk-base-', copy: [WALKER, PAGE] });
      trees.unshift({ label: 'base', root: base.dir, ref: `${opts.base} (${base.sha.slice(0, 7)})` });
    }
    const walksById = {};
    for (const t of trees) {
      try {
        t.walker = await loadWalker(t.root, cacheDirFor(cleanups), cleanups);
        ownSignals();
        const cat = t.walker.catalogue();
        // A game or skill only one side has is walked on that side, and reported as a walk the other has not.
        const known = (list, key) => list && (t.label === 'base' ? list.filter((x) => cat.some((c) => c[key] === x)) : list);
        t.walks = planWalks(cat, { games: known(opts.games, 'game'), skills: known(opts.skills, 'skill') });
      } catch (e) {
        if (t.label === 'base') throw new UsageError(`${t.ref} cannot be walked (${String(e.message ?? e).split('\n')[0]}); choose a later --base.`);
        throw new UsageError(e.message ?? String(e));
      }
    }
    for (const t of trees) t.rules = rulesFor(t.walker, trees.at(-1).walker);
    const total = trees.reduce((n, t) => n + t.walks.length, 0);
    let done = 0;
    await walkTrees(trees, jobs, opts.checkPage, cleanups, (n) => {
      done += n;
      if (process.stderr.isTTY) process.stderr.write(`\r${done}/${total} walks`);
    });
    for (const t of trees) {
      t.states = t.record.reduce((n, r) => n + r.states.length, 0);
      walksById[t.label] = new Map(t.walks.map((w, i) => [t.record[i].id, w]));
    }
    if (process.stderr.isTTY) process.stderr.write('\n');

    for (const t of trees) {
      const refused = t.record.filter((r) => r.states[0]?.name === 'cannot present').length;
      console.log(`${t.label === 'base' ? 'Base' : 'Walked'} ${t.ref}: ${count(t.record.length, 'walk')}, ${count(t.states, 'state')}${refused ? `, ${count(refused, 'walk')} of questions the game cannot present` : ''}.`);
      const inFull = t.record.filter((r) => r.inFull !== undefined);
      if (inFull.length > 0) console.log(`  ${count(inFull.length, 'walk')} drawn by happy-dom, which is slow (the first: ${inFull[0].inFull}).`);
      if (!t.walker.questionStep) console.log('  It has no test kit (src/test-support/): its plan steps were built by the rule of the checkout walked.');
    }
    const branch = trees.at(-1);
    let diffs = [];
    if (opts.base) {
      if (trees[0].record.length > 0 && trees[0].record.every((r) => r.error && r.states.length === 0)) {
        throw new UsageError(`${trees[0].ref} cannot be walked (${trees[0].record[0].error}); choose a later --base.`);
      }
      diffs = diffRecords(trees[0].record, branch.record);
      for (const d of diffs.slice(0, opts.limit)) {
        const detail = detailOf(d, trees, walksById);
        if (detail) d.detail = detail;
      }
      console.log('');
      console.log(report(diffs, { limit: opts.limit }));
    }
    const wrong = opts.checkPage ? trees.flatMap((t) => t.record.filter((r) => r.pageDiffers).map((r) => `  ${t.label}: ${r.id} · ${r.pageDiffers}`)) : [];
    if (opts.checkPage) console.log(`\n${wrong.length === 0 ? "The walk's own page draws every walk as happy-dom does." : `${count(wrong.length, 'walk')} drawn otherwise than by happy-dom:\n${wrong.slice(0, opts.limit).join('\n')}`}`);
    // A walk that throws fails the run on either side, even where both throw the same and nothing differs.
    const thrown = thrownWalks(trees);
    console.log('');
    console.log(thrownReport(thrown, opts.limit));
    console.log(`\n${((Date.now() - started) / 1000).toFixed(1)} s.`);
    return wrong.length > 0 ? 1 : exitCode({ diffs, thrown }, opts);
  } finally {
    await cleanup();
  }
}

if (!isMainThread) workerMain();
else main().then(
  (code) => process.exit(code),
  (e) => {
    console.error(e.message ?? e);
    process.exit(e instanceof UsageError ? 2 : 1);
  },
);
