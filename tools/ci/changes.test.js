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

  it.each(['src/flight/flight.ts', 'src/app/app.ts', 'src/rewards/constellations.ts', 'tools/flight/check.js'])('runs the flight check when %s changes', (path) => {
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

  it('reads a last line without its newline', () => {
    const out = execFileSync('bash', [SCRIPT], { input: 'docs/a.md\nsrc/b.ts', encoding: 'utf8' });
    expect(out).toContain('long=true');
  });
});
