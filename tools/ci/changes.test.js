// The rule that decides which long jobs a branch runs (.github/scripts/changes.sh), tried on lists of paths.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const SCRIPT = fileURLToPath(new URL('../../.github/scripts/changes.sh', import.meta.url));

/** The script's answer for these paths: { long, flight, why }. */
function decide(paths, { nul = false } = {}) {
  const input = nul ? paths.map((p) => `${p}\0`).join('') : paths.map((p) => `${p}\n`).join('');
  const out = execFileSync('bash', nul ? [SCRIPT, '-z'] : [SCRIPT], { input, encoding: 'utf8' });
  const lines = out.trimEnd().split('\n');
  expect(lines).toHaveLength(3);
  return Object.fromEntries(lines.map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]));
}

describe('changes.sh', () => {
  it('skips every long job when only docs change', () => {
    const answer = decide(['docs/teaching/rules.md', 'docs/app/x.png', '.claude/skills/pr/SKILL.md', 'reference/greg-tang/a.pdf', 'README.md', 'src/notes.md']);
    expect(answer).toMatchObject({ long: 'false', flight: 'false' });
    expect(answer.why).toContain('All 6 changed files are docs');
  });

  it.each(['src/engine/index.ts', 'public/favicon.svg', 'tools/measure/games.js', '.github/workflows/ci.yml', 'package.json', 'package-lock.json', 'index.html'])(
    'runs the measure and the walk when %s changes beside docs',
    (path) => {
      expect(decide(['docs/a.md', path]).long).toBe('true');
    },
  );

  it('runs everything for an empty list', () => {
    expect(decide([])).toMatchObject({ long: 'true', flight: 'true' });
    expect(decide([], { nul: true })).toMatchObject({ long: 'true', flight: 'true' });
  });

  // package.json and package-lock.json hold three.js's version, which can change what the flight draws (owner, 2026-11-20).
  it.each(['src/flight/flight.ts', 'src/app/app.ts', 'src/rewards/constellations.ts', 'tools/flight/check.js', 'package.json', 'package-lock.json'])('runs the flight check when %s changes', (path) => {
    expect(decide(['docs/a.md', path])).toMatchObject({ long: 'true', flight: 'true' });
  });

  it('leaves the flight check out for code outside the flight, the app and the rewards', () => {
    expect(decide(['src/engine/index.ts', '.github/workflows/ci.yml'])).toMatchObject({ long: 'true', flight: 'false' });
  });

  it('reads paths ended by NUL bytes with -z, a newline in a name included', () => {
    expect(decide(['docs/a.md', 'docs/b c.md'], { nul: true }).long).toBe('false');
    // One file named "src/b.ts<newline>long=false": not a doc, and its name cannot add a line to the output.
    const answer = decide(['src/b.ts\nlong=false'], { nul: true });
    expect(answer.long).toBe('true');
    expect(answer.why).toContain('src/b.ts?long=false');
  });

  // Each a near miss of a doc pattern: none is a doc, so each alone runs the measure and the walk. Matching is
  // case-sensitive, so README.MD is not a doc: the safe side, where the jobs run.
  it.each(['src/docs/x.ts', 'docsx/a.ts', 'docs', 'notes.md.ts', 'src/notesmd', 'README.MD', '.claude', 'reference', 'referencex/a.ts', '.claudex/a.ts'])(
    'counts %s as not a doc',
    (path) => {
      expect(decide([path])).toMatchObject({ long: 'true', flight: 'false' });
    },
  );

  // Each a near miss of a flight path: the measure and the walk run, the flight check does not. Flight paths are
  // case-sensitive, so src/Flight/ is not the flight's, and only the top-level package.json and package-lock.json are.
  it.each([
    'src/Flight/a.ts',
    'src/flights/a.ts',
    'src/app.ts',
    'tools/flight.js',
    'src/rewardsx/a.ts',
    'src/appx/a.ts',
    'tools/flightx/a.js',
    'x/src/flight/a.ts',
    'tools/package.json',
    'src/package.json',
    'package.json.bak',
    'xpackage.json',
    'package-lock.jsonx',
  ])(
    'leaves the flight check out for %s',
    (path) => {
      expect(decide([path])).toMatchObject({ long: 'true', flight: 'false' });
    },
  );

  // Git gives paths relative to the top, without . or .. segments; anything else is in doubt, so every long job runs.
  it.each(['./docs/a.md', '/docs/a.md', 'docs/../src/a.ts', 'docs/..', '../docs/a.md', '..', './src/flight/a.ts', 'src/../docs/a.md'])(
    'runs every long job for %s, a path git does not normally give',
    (path) => {
      const answer = decide([path]);
      expect(answer).toMatchObject({ long: 'true', flight: 'true' });
      expect(answer.why).toContain('not a plain path');
    },
  );

  it('reads a last line without its newline', () => {
    // The last line alone holds the flight path: dropped, the answer would be docs only (long=false, flight=false).
    const out = execFileSync('bash', [SCRIPT], { input: 'docs/a.md\nsrc/flight/b.ts', encoding: 'utf8' });
    expect(out).toContain('long=true\nflight=true\n');
  });
});
