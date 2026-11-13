/**
 * Checkouts for the scripts that compare two builds (tools/measure, tools/walk):
 * git, a temporary worktree of another ref with this checkout's node_modules and
 * the script's own files, the report's name for this checkout, and cleanup that
 * runs however the script ends.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** A mistake in how a script was called, or a setup it cannot run on: one sentence, exit code 2. */
export class UsageError extends Error {}

export const git = (args, cwd = ROOT) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

/**
 * A temporary git worktree of `ref`, with this checkout's node_modules and the
 * files in `copy` (paths relative to the repository, copied from this checkout).
 * Its removal is registered in `cleanups` before anything is put in it.
 */
export function baseTree(ref, cleanups, { prefix, copy }) {
  let sha;
  try {
    sha = git(['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]).trim();
  } catch {
    throw new UsageError(`--base ${ref} is not a commit in this repository.`);
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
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
  for (const f of copy) {
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    fs.copyFileSync(path.join(ROOT, f), path.join(dir, f));
  }
  return { dir, sha };
}

/** What this checkout is, for the report: its branch (or commit), and whether it has changes not committed. */
export function describeCheckout() {
  try {
    const branch = git(['rev-parse', '--abbrev-ref', 'HEAD']).trim();
    const name = branch === 'HEAD' ? git(['rev-parse', '--short', 'HEAD']).trim() : branch;
    const dirty = git(['status', '--porcelain']).trim() !== '';
    return `this checkout (${name}${dirty ? ', with changes not committed' : ''})`;
  } catch {
    return 'this checkout';
  }
}

/**
 * Cleanups undone in reverse order on every way out: a normal end, an error,
 * SIGINT, SIGTERM or SIGHUP, an uncaught exception or rejection, and a closed
 * output pipe (`| head`: EPIPE, exit 141 as for SIGPIPE). Push a function onto
 * `cleanups`; call `cleanup()` in a `finally`. Vite's dev server (and
 * Playwright) add signal handlers that exit at once, before the temporary
 * worktree is removed: call `ownSignals()` after each thing that may add one,
 * and only this script's handler is kept.
 */
export function exitCleanly() {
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
  const exitAfterCleanup = (code) => void cleanup().then(() => process.exit(code));
  const SIGNALS = { SIGINT: 130, SIGTERM: 143, SIGHUP: 129 };
  const onSignal = (signal) => exitAfterCleanup(SIGNALS[signal]);
  const ownSignals = () => {
    for (const signal of Object.keys(SIGNALS)) {
      for (const l of process.listeners(signal)) if (l !== onSignal) process.removeListener(signal, l);
      if (!process.listeners(signal).includes(onSignal)) process.on(signal, onSignal);
    }
  };
  ownSignals();
  // The reader went away: nothing more can be printed, so stop, after the cleanup.
  const onOutputError = (e) => exitAfterCleanup(e?.code === 'EPIPE' ? 141 : 1);
  process.stdout.on('error', onOutputError);
  process.stderr.on('error', onOutputError);
  const onUncaught = (e) => {
    try {
      process.stderr.write(`${e?.stack ?? e}\n`);
    } catch {
      // stderr is gone too
    }
    exitAfterCleanup(1);
  };
  process.on('uncaughtException', onUncaught);
  process.on('unhandledRejection', onUncaught);
  return { cleanups, cleanup, ownSignals };
}
