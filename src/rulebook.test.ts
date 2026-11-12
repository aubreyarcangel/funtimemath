/**
 * The rule book (docs/teaching/rules.md) and the tests that cite it stay in step:
 * - every rule number a test names is a rule of the book;
 * - the coverage map (docs/fidelity/README.md, section 12) gives every rule one class, its counts add up,
 *   and every test file it names for a rule exists.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const SRC = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(SRC, '..');
const RULES = readFileSync(join(ROOT, 'docs/teaching/rules.md'), 'utf8');
const FIDELITY = readFileSync(join(ROOT, 'docs/fidelity/README.md'), 'utf8');

function testFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? testFiles(p) : /\.test\.tsx?$/.test(name) ? [p] : [];
  });
}

/** The rule numbers of the book: its rows `| R12 | ...` (section 9's `| R150 |` too). */
const BOOK = new Set([...RULES.matchAll(/^\|\s*R(\d{1,3})\s*\|/gm)].map((m) => Number(m[1])));
const HIGHEST = Math.max(...BOOK);

const CLASSES = ['enforced', 'review', 'not built', 'being closed', 'not applicable', 'gap'] as const;
type Class = (typeof CLASSES)[number];

interface MapRow {
  readonly rules: readonly number[];
  readonly cls: Class;
  readonly where: string;
  readonly proved: boolean;
}

/** Every rule number a text names, a range such as "R56 to R58" included. */
function mentioned(text: string): Set<number> {
  const out = new Set<number>();
  for (const m of text.matchAll(/(?<![A-Za-z0-9_])R(\d{1,3})(?:\s+to\s+R(\d{1,3}))?(?![0-9A-Za-z_])/g)) {
    const a = Number(m[1]);
    const b = m[2] ? Number(m[2]) : a;
    for (let r = a; r <= b; r++) out.add(r);
  }
  return out;
}

/** The coverage map: rows `| R38 to R40 | enforced | `file` | yes |` of section 12. */
function coverageMap(): { rows: MapRow[]; counts: Record<string, number>; proved: number } {
  const start = FIDELITY.indexOf('## 12. ');
  expect(start, 'section 12 of the fidelity record').toBeGreaterThan(-1);
  const rest = FIDELITY.slice(start + 1);
  const end = rest.search(/\n## /);
  const section = end === -1 ? rest : rest.slice(0, end);
  const rows: MapRow[] = [];
  for (const line of section.split('\n')) {
    const m = line.match(/^\|\s*(R\d+(?: to R\d+)?(?:, R\d+(?: to R\d+)?)*)\s*\|\s*([a-z ]+?)\s*\|\s*(.*?)\s*\|\s*(yes)?\s*\|$/);
    if (!m) continue;
    const rules: number[] = [];
    for (const part of m[1]!.split(', ')) {
      const range = part.match(/^R(\d+)(?: to R(\d+))?$/)!;
      const a = Number(range[1]);
      const b = range[2] ? Number(range[2]) : a;
      for (let r = a; r <= b; r++) rules.push(r);
    }
    rows.push({ rules, cls: m[2] as Class, where: m[3]!, proved: m[4] === 'yes' });
  }
  const counts: Record<string, number> = {};
  const line = section.match(/Counts: ([^\n]*)\./);
  expect(line, 'a "Counts:" line in section 12').not.toBeNull();
  for (const m of line![1]!.matchAll(/(enforced|review|not built|being closed|not applicable|gap) (\d+)/g)) counts[m[1]!] = Number(m[2]);
  const proved = section.match(/Proved by mutation: (\d+) rules/);
  expect(proved, 'a "Proved by mutation: N rules" sentence in section 12').not.toBeNull();
  return { rows, counts, proved: Number(proved![1]) };
}

describe('the rule numbers tests cite are rules of the book', () => {
  it('the book has rules R1 to its last, with none missing', () => {
    expect(HIGHEST).toBeGreaterThanOrEqual(164);
    for (let r = 1; r <= HIGHEST; r++) expect(BOOK.has(r), `R${r}`).toBe(true);
  });

  it('every "R" and number in a test file is a rule of the book', () => {
    const bad: string[] = [];
    for (const f of testFiles(SRC)) {
      const text = readFileSync(f, 'utf8');
      for (const m of text.matchAll(/(?<![A-Za-z0-9_])R(\d{1,3})(?![0-9A-Za-z_])/g)) {
        if (!BOOK.has(Number(m[1]))) bad.push(`${relative(ROOT, f)}: R${m[1]}`);
      }
    }
    expect([...new Set(bad)]).toEqual([]);
  });
});

describe('the coverage map (docs/fidelity/README.md, section 12)', () => {
  const { rows, counts, proved } = coverageMap();

  it('gives every rule of the book exactly one class', () => {
    const seen = new Map<number, number>();
    for (const row of rows) for (const r of row.rules) seen.set(r, (seen.get(r) ?? 0) + 1);
    for (let r = 1; r <= HIGHEST; r++) expect(seen.get(r), `R${r}`).toBe(1);
    expect([...seen.keys()].filter((r) => !BOOK.has(r))).toEqual([]);
    for (const row of rows) expect(CLASSES, row.where).toContain(row.cls);
  });

  it('its counts are the rows\' counts', () => {
    const real: Record<string, number> = {};
    for (const row of rows) real[row.cls] = (real[row.cls] ?? 0) + row.rules.length;
    for (const cls of CLASSES) expect(counts[cls] ?? 0, cls).toBe(real[cls] ?? 0);
    expect(Object.values(counts).reduce((a, b) => a + b, 0)).toBe(HIGHEST);
  });

  it('the number of rules marked proved by mutation is the number the section states, and only enforced rules are marked', () => {
    const marked = rows.filter((row) => row.proved);
    expect(marked.every((row) => row.cls === 'enforced')).toBe(true);
    expect(marked.reduce((n, row) => n + row.rules.length, 0)).toBe(proved);
    expect(proved).toBeLessThanOrEqual(counts.enforced!);
  });

  it('every rule "enforced by test" names test files that exist and that name the rule', () => {
    const enforced = rows.filter((row) => row.cls === 'enforced');
    expect(enforced.length).toBeGreaterThan(0);
    for (const row of enforced) {
      const files = [...row.where.matchAll(/`([^`]+)`/g)].map((m) => m[1]!);
      expect(files.length, `R${row.rules[0]} names no test file`).toBeGreaterThan(0);
      for (const f of files) {
        expect(f, `R${row.rules[0]}`).toMatch(/^src\/.*\.test\.tsx?$/);
        expect(existsSync(join(ROOT, f)), `R${row.rules[0]}: ${f}`).toBe(true);
        const named = mentioned(readFileSync(join(ROOT, f), 'utf8'));
        for (const r of row.rules) expect(named.has(r), `${f} does not name R${r}`).toBe(true);
      }
    }
  });
});
