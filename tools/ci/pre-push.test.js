// The pre-push hook (.githooks/pre-push), tried on real pushes to a temporary bare repository, never to origin.
// The hook's checks are replaced by fast stand-ins: `npm` and `npx` first on PATH, which fail on a marker in the
// copy's src/ (a type error marker for the typecheck, a banned word for the rule tests) and log where they ran.
// So this tests the hook's own logic: which commit it judges, what it skips, what it prints. That the real checks
// catch a real type error and banned word was tried by hand (the pull request has the output).
import { spawnSync, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const HOOKS = fileURLToPath(new URL('../../.githooks', import.meta.url));
// Built from parts so no source file holds the word.
const BANNED = 'lad' + 'der';

let dir, repo, remote, bin, log;

const git = (...args) => execFileSync('git', args, { cwd: repo, encoding: 'utf8', env: gitEnv() }).trim();
function gitEnv() {
  const env = { ...process.env, PATH: `${bin}:${process.env.PATH}`, STANDIN_LOG: log, GIT_CONFIG_NOSYSTEM: '1', HOME: dir };
  for (const k of Object.keys(env)) if (k.startsWith('GIT_') && k !== 'GIT_CONFIG_NOSYSTEM') delete env[k];
  return env;
}
/** Pushes and returns { status, out } with the hook's output, both streams. */
function push(...refspecs) {
  const r = spawnSync('git', ['push', '--porcelain', 'remote', ...refspecs], { cwd: repo, encoding: 'utf8', env: gitEnv() });
  return { status: r.status, out: `${r.stdout}${r.stderr}` };
}
const remoteHas = (branch) => spawnSync('git', ['rev-parse', '--verify', '-q', `refs/heads/${branch}`], { cwd: remote }).status === 0;
const runs = () => (existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n').filter(Boolean) : []);
function commit(branch, files) {
  git('checkout', '-q', '-B', branch, 'base');
  for (const [p, text] of Object.entries(files)) writeFileSync(join(repo, p), text);
  git('add', '--', ...Object.keys(files));
  git('commit', '-q', '-m', branch);
}

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'pre-push-test-'));
  repo = join(dir, 'repo');
  remote = join(dir, 'remote.git');
  bin = join(dir, 'bin');
  log = join(dir, 'runs.log');
  mkdirSync(bin);
  // Stand-ins: each logs "<cwd> <args>" and fails on its marker in the copy's src/.
  const standIn = (marker) => `#!/usr/bin/env bash\necho "$PWD $*" >> "$STANDIN_LOG"\nif grep -rqi -- '${marker}' src; then echo "found ${marker} in src"; exit 1; fi\n`;
  writeFileSync(join(bin, 'npm'), standIn('TYPE_ERROR'));
  writeFileSync(join(bin, 'npx'), standIn(BANNED));
  chmodSync(join(bin, 'npm'), 0o755);
  chmodSync(join(bin, 'npx'), 0o755);
  execFileSync('git', ['init', '-q', '--bare', remote]);
  execFileSync('git', ['init', '-q', '-b', 'main', repo]);
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 'test@example.invalid');
  git('config', 'core.hooksPath', HOOKS);
  git('remote', 'add', 'remote', remote);
  mkdirSync(join(repo, 'src'));
  mkdirSync(join(repo, 'node_modules'));
  writeFileSync(join(repo, '.gitignore'), 'node_modules\n');
  writeFileSync(join(repo, 'src', 'a.ts'), 'export const a = 1;\n');
  git('add', '.gitignore', 'src/a.ts');
  git('commit', '-q', '-m', 'base');
  git('branch', 'base');
});

afterAll(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
});

describe('pre-push', () => {
  it('passes a clean commit, runs all three checks in a copy, and removes the copy', () => {
    commit('clean', { 'src/b.ts': 'export const b = 2;\n' });
    const before = runs().length;
    const r = push('clean');
    expect(r.status, r.out).toBe(0);
    expect(r.out).toMatch(/pre-push: typecheck, lint and rule tests passed on 1 commit\(s\) in \d+\.\ds\./);
    expect(remoteHas('clean')).toBe(true);
    const these = runs().slice(before);
    expect(these.map((l) => l.split(' ').slice(1).join(' '))).toEqual([
      'run --silent typecheck',
      'run --silent lint',
      'vitest run src/boundaries.test.ts src/rulebook.test.ts src/app-notes.test.ts',
    ]);
    const where = these[0].split(' ')[0];
    expect(where).not.toBe(repo);
    expect(existsSync(where)).toBe(false);
  });

  it('refuses a commit that adds a banned word under src/, and says which check failed and how to run it', () => {
    commit('words', { 'src/c.ts': `// a ${BANNED}\nexport const c = 3;\n` });
    const r = push('words');
    expect(r.status).not.toBe(0);
    expect(r.out).toContain('pre-push: rule tests FAILED on');
    expect(r.out).toContain('Run it by hand, with that commit checked out: npx vitest run src/boundaries.test.ts');
    expect(r.out).toContain(`found ${BANNED} in src`);
    expect(r.out).not.toContain('typecheck FAILED');
    expect(r.out).toContain('push refused');
    expect(remoteHas('words')).toBe(false);
  });

  it('refuses a commit with a type error', () => {
    commit('types', { 'src/d.ts': 'export const d: number = "TYPE_ERROR";\n' });
    const r = push('types');
    expect(r.status).not.toBe(0);
    expect(r.out).toContain('pre-push: typecheck FAILED on');
    expect(r.out).toContain('npm run --silent typecheck');
    expect(remoteHas('types')).toBe(false);
  });

  it('skips a deleted ref without running a check', () => {
    commit('gone', { 'src/e.ts': 'export const e = 5;\n' });
    expect(push('gone').status).toBe(0);
    const before = runs().length;
    const r = push(':gone');
    expect(r.status, r.out).toBe(0);
    expect(remoteHas('gone')).toBe(false);
    expect(runs().length).toBe(before);
  });

  it('skips a tag', () => {
    commit('tagged', { 'src/t.ts': 'export const t = "TYPE_ERROR";\n' });
    git('tag', 'v-test');
    const before = runs().length;
    const r = push('refs/tags/v-test');
    expect(r.status, r.out).toBe(0);
    expect(runs().length).toBe(before);
  });

  it('judges the pushed commit: a dirty tree with an error does not block a clean commit', () => {
    commit('dirty-tree', { 'src/f.ts': 'export const f = 6;\n' });
    writeFileSync(join(repo, 'src', 'f.ts'), `export const f: number = "TYPE_ERROR"; // ${BANNED}\n`);
    writeFileSync(join(repo, 'src', 'untracked.ts'), 'export const u = "TYPE_ERROR";\n');
    try {
      const r = push('dirty-tree');
      expect(r.status, r.out).toBe(0);
      expect(remoteHas('dirty-tree')).toBe(true);
    } finally {
      git('checkout', '-q', '--', 'src/f.ts');
      rmSync(join(repo, 'src', 'untracked.ts'));
    }
  });

  it('judges the pushed commit: a clean tree does not excuse a bad commit', () => {
    commit('bad-commit', { 'src/g.ts': 'export const g = "TYPE_ERROR";\n' });
    writeFileSync(join(repo, 'src', 'g.ts'), 'export const g = 7;\n');
    try {
      const r = push('bad-commit');
      expect(r.status).not.toBe(0);
      expect(r.out).toContain('typecheck FAILED');
    } finally {
      git('checkout', '-q', '--', 'src/g.ts');
    }
  });

  it('checks a commit once when several refs point at it', () => {
    commit('twin-a', { 'src/h.ts': 'export const h = 8;\n' });
    git('branch', '-f', 'twin-b', 'twin-a');
    const before = runs().length;
    const r = push('twin-a', 'twin-b');
    expect(r.status, r.out).toBe(0);
    expect(r.out).toContain('passed on 1 commit(s)');
    expect(runs().length - before).toBe(3);
  });

  it('refuses the push and says to run npm ci when node_modules is missing', () => {
    commit('no-modules', { 'src/i.ts': 'export const i = 9;\n' });
    rmSync(join(repo, 'node_modules'), { recursive: true });
    try {
      const r = push('no-modules');
      expect(r.status).not.toBe(0);
      expect(r.out).toContain('Run `npm ci` there');
      expect(remoteHas('no-modules')).toBe(false);
    } finally {
      mkdirSync(join(repo, 'node_modules'));
    }
  });
});
