#!/usr/bin/env node
/**
 * The identical-pages walk: every question of the four games (each skill, stage
 * and fact; practice and a check; right, wrong then right, wrong twice) walked
 * through the real session runner, every state drawn by the game's own view in
 * happy-dom, and its page markup, spoken prompt and maths shown recorded; with
 * --base, the same for another git ref, and every difference reported. See
 * docs/agents/walking.md and `npm run walk -- --help`.
 *
 * Runs in Node with happy-dom, which the tests already use: no browser, so it
 * proves what a child sees and hears is the same, not where it sits on the
 * screen (that is `npm run measure`).
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, UsageError, baseTree, describeCheckout, exitCleanly } from '../measure/tree.js';
import * as rules from './lib.js';
import { USAGE, diffRecords, excerpt, parseArgs, planWalks, report, walkId } from './lib.js';

const WALKER = 'tools/walk/walker.ts';
/** Walks between two ends of a task, so happy-dom can let go of the pages drawn (docs/agents/testing.md). */
const PER_TASK = 10;

const hash = (s) => createHash('sha1').update(s).digest('base64url');
const nextTask = () => new Promise((resolve) => setImmediate(resolve));

/** The walker of the checkout at `root`, loaded with Vite (removed by `cleanups`). */
async function loadWalker(root, cleanups) {
  const { createServer } = await import('vite');
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), 'walk-vite-'));
  cleanups.push(() => fs.rmSync(cacheDir, { recursive: true, force: true }));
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

/** One tree's record: every walk, each state hashed. Reports progress on a terminal. */
async function walkTree(tree, walks, progress) {
  const record = [];
  let states = 0;
  for (let i = 0; i < walks.length; i++) {
    const w = walks[i];
    const r = tree.walker.walk(w, rules);
    states += r.states.length;
    record.push({
      id: walkId(w, r.itemKey),
      game: w.game,
      skill: w.skill,
      stage: w.stage,
      fact: r.itemKey,
      kind: w.kind,
      path: w.path,
      states: r.states.map((s) => ({ name: s.name, markup: hash(s.markup), speech: hash(s.speech), said: s.said, maths: s.maths })),
      ...(r.error ? { error: r.error } : {}),
    });
    if (i % PER_TASK === PER_TASK - 1) {
      await nextTask();
      progress(i + 1);
    }
  }
  return { record, states };
}

/** Both sides of a difference, where the record holds only hashes: the walk redrawn to that state on each side. */
function detailOf(d, trees, walksById) {
  if (d.what !== 'markup' && d.what !== 'speech') return null;
  const [base, branch] = trees.map((t) => {
    const w = walksById[t.label].get(d.id);
    return w ? t.walker.walk(w, rules, d.index + 1).states[d.index] : null;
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
  try {
    const trees = [{ label: 'branch', root: ROOT, ref: describeCheckout() }];
    if (opts.base) {
      const base = baseTree(opts.base, cleanups, { prefix: 'walk-base-', copy: [WALKER] });
      trees.unshift({ label: 'base', root: base.dir, ref: `${opts.base} (${base.sha.slice(0, 7)})` });
    }
    const walksById = {};
    for (const t of trees) {
      try {
        t.walker = await loadWalker(t.root, cleanups);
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
    const total = trees.reduce((n, t) => n + t.walks.length, 0);
    let done = 0;
    for (const t of trees) {
      const before = done;
      const r = await walkTree(t, t.walks, (n) => {
        done = before + n;
        if (process.stderr.isTTY) process.stderr.write(`\r${done}/${total} walks`);
      });
      done = before + t.walks.length;
      t.record = r.record;
      t.states = r.states;
      walksById[t.label] = new Map(t.walks.map((w, i) => [r.record[i].id, w]));
    }
    if (process.stderr.isTTY) process.stderr.write('\n');

    for (const t of trees) {
      const refused = t.record.filter((r) => r.states[0]?.name === 'cannot present').length;
      console.log(`${t.label === 'base' ? 'Base' : 'Walked'} ${t.ref}: ${count(t.record.length, 'walk')}, ${count(t.states, 'state')}${refused ? `, ${count(refused, 'walk')} of questions the game cannot present` : ''}.`);
    }
    const branch = trees.at(-1);
    let failing;
    if (opts.base) {
      if (trees[0].record.length > 0 && trees[0].record.every((r) => r.error && r.states.length === 0)) {
        throw new UsageError(`${trees[0].ref} cannot be walked (${trees[0].record[0].error}); choose a later --base.`);
      }
      const diffs = diffRecords(trees[0].record, branch.record);
      for (const d of diffs.slice(0, opts.limit)) {
        const detail = detailOf(d, trees, walksById);
        if (detail) d.detail = detail;
      }
      console.log('');
      console.log(report(diffs, { limit: opts.limit }));
      failing = diffs.length;
    } else {
      const thrown = branch.record.filter((r) => r.error);
      console.log(thrown.length === 0 ? 'No walk throws.' : `${count(thrown.length, 'walk')} threw:`);
      for (const r of thrown.slice(0, opts.limit)) console.log(`  ${r.id} · after ${r.states.length} states · ${r.error}`);
      if (thrown.length > opts.limit) console.log(`  … ${thrown.length - opts.limit} more not shown (--limit all shows every one).`);
      failing = thrown.length;
    }
    console.log(`\n${((Date.now() - started) / 1000).toFixed(1)} s.`);
    return failing > 0 ? 1 : 0;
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
