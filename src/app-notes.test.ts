/**
 * The app's Interpretations (one file each in docs/app/, indexed in docs/app.md; issue #57) and everything that
 * cites them stay in step:
 * - the notes are numbered 1 to N with no gap or repeat; each file is named by its number (two digits below 100,
 *   so the names never change), its heading carries that number, and the index in docs/app.md lists every file
 *   once, in order;
 * - every relative link in docs/app.md and docs/app/*.md, and every link anywhere to them, reaches a file (and a
 *   heading, when it names one);
 * - a note's browser measurements live beside it in docs/app/measurements/, in a file with the note's own name,
 *   titled with its number and title, linked from the note and linking back; no note carries a log under the old
 *   "Measured in Chromium" heading;
 * - every relative inline link, [text](target), in a Markdown file under docs/ and in AGENTS.md, CONTEXT.md and
 *   README.md reaches a file (and a heading, when it names one), so a doc cites another by a link this test can
 *   follow (docs/agents/build-and-review.md#builders). Links inside code blocks are read too; reference-style links,
 *   HTML links and angle-bracket targets are not followed;
 * - every number in "Interpretation N", "Interpretations N, M and K" or "Interpretations N to M" in src/, docs/, CONTEXT.md, AGENTS.md,
 *   README.md and .claude/ names a note that exists (in engine.md's list when the citation names engine.md, or
 *   sits in engine.md or src/engine/ without naming app.md; otherwise in the app's).
 * Plain file reading; no DOM.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');
const APP = 'docs/app.md';
const NOTES_DIR = 'docs/app';

/** The lines of a `## ` section, heading excluded, up to the next `#` or `##` heading. */
function section(text: string, heading: string): string[] {
  const lines = text.split('\n');
  const at = lines.indexOf(heading);
  if (at < 0) return [];
  const end = lines.findIndex((l, i) => i > at && /^#{1,2} /.test(l));
  return lines.slice(at + 1, end < 0 ? undefined : end);
}

const numbered = (lines: string[]) => lines.flatMap((l) => /^(\d+)\. /.exec(l)?.[1] ?? []).map(Number);

const fileNumber = (f: string) => Number(/^(\d+)-/.exec(f)?.[1]);
/** The note files in number order (not name order: 100 sorts after 99). */
const NOTE_FILES = readdirSync(join(ROOT, NOTES_DIR))
  .filter((f) => f.endsWith('.md'))
  .sort((a, b) => fileNumber(a) - fileNumber(b) || a.localeCompare(b));

const MEASURE_DIR = `${NOTES_DIR}/measurements`;
const MEASURE_README = 'README.md';
/** The measurements files (the folder's README aside). */
const MEASURE_FILES = existsSync(join(ROOT, MEASURE_DIR))
  ? readdirSync(join(ROOT, MEASURE_DIR))
      .filter((f) => f.endsWith('.md') && f !== MEASURE_README)
      .sort()
  : [];

const APP_NUMBERS: number[] = NOTE_FILES.map(fileNumber);
const ENGINE_NUMBERS: number[] = numbered(section(read('docs/engine.md'), '## Interpretations'));

/** GitHub's heading anchors of a Markdown text. */
function anchors(text: string): Set<string> {
  const seen = new Map<string, number>();
  const out = new Set<string>();
  let fence = false;
  for (const line of text.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    const m = fence ? null : /^#{1,6}\s+(.*?)\s*#*\s*$/.exec(line);
    if (!m) continue;
    const base = m[1]!
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]/gu, '')
      .replace(/\s/g, '-');
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    out.add(n === 0 ? base : `${base}-${n}`);
  }
  return out;
}

interface Link {
  readonly from: string;
  readonly line: number;
  readonly target: string;
  readonly path: string;
  readonly frag: string;
}

/** Every relative inline link of a Markdown file, its target resolved to a repo path. */
function links(file: string): Link[] {
  const out: Link[] = [];
  read(file)
    .split('\n')
    .forEach((text, i) => {
      for (const m of text.matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
        const target = m[1]!;
        if (/^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
        const hash = target.indexOf('#');
        const p = hash < 0 ? target : target.slice(0, hash);
        const frag = hash < 0 ? '' : target.slice(hash + 1);
        const path = p ? posix.normalize(posix.join(posix.dirname(file), p)).replace(/\/$/, '') : file;
        out.push({ from: file, line: i + 1, target, path, frag });
      }
    });
  return out;
}

/** Why a link does not resolve, or null. */
function broken(l: Link): string | null {
  if (l.path.startsWith('..')) return 'leaves the repo';
  const abs = join(ROOT, l.path);
  if (!existsSync(abs)) return `${l.path} does not exist`;
  if (l.frag && l.path.endsWith('.md') && !anchors(readFileSync(abs, 'utf8')).has(l.frag)) return `${l.path} has no heading #${l.frag}`;
  return null;
}

const describeBroken = (ls: Link[]) =>
  ls.flatMap((l) => {
    const why = broken(l);
    return why ? [`${l.from}:${l.line} (${l.target}): ${why}`] : [];
  });

/** The repo's own text files where citations and links live (not node_modules, not other worktrees). */
function scanned(): string[] {
  const out: string[] = [];
  const walk = (rel: string) => {
    const abs = join(ROOT, rel);
    if (!existsSync(abs)) return;
    if (statSync(abs).isFile()) {
      if (/\.(md|ts|tsx|mjs|js|css|html|json)$/.test(rel)) out.push(rel);
      return;
    }
    for (const name of readdirSync(abs).sort()) {
      if (name === 'node_modules' || name === 'worktrees' || name === '.git') continue;
      walk(rel ? `${rel}/${name}` : name);
    }
  };
  for (const p of ['src', 'docs', 'CONTEXT.md', 'AGENTS.md', 'README.md', '.claude']) walk(p);
  return out;
}

const SCANNED = scanned();

/** Every Markdown file under docs/, with AGENTS.md, CONTEXT.md and README.md where present. */
const DOCS = SCANNED.filter((f) => f.endsWith('.md') && (f.startsWith('docs/') || ['AGENTS.md', 'CONTEXT.md', 'README.md'].includes(f)));

describe('the links of docs/ and the root docs', () => {
  it('every relative link in them reaches a file (and its heading, when it names one)', () => {
    expect(DOCS).toEqual(expect.arrayContaining(['AGENTS.md', 'CONTEXT.md', 'docs/agents/build-and-review.md', APP]));
    expect(describeBroken(DOCS.flatMap(links))).toEqual([]);
  });
});

describe('the Interpretations of docs/app.md', () => {
  it('are numbered 1 to N, with no gap and no repeat', () => {
    expect(APP_NUMBERS.length).toBeGreaterThan(0);
    expect(APP_NUMBERS).toEqual(APP_NUMBERS.map((_, i) => i + 1));
  });

  it('each file in docs/app/ is named by its number, and its heading carries that number', () => {
    for (const f of NOTE_FILES) {
      expect(f, f).toMatch(/^\d+-[a-z0-9]+(-[a-z0-9]+)*\.md$/);
      expect(f.split('-')[0], `${f}: the number is written with at least two digits, no more than it needs`).toBe(
        String(fileNumber(f)).padStart(2, '0'),
      );
      const head = read(`${NOTES_DIR}/${f}`).split('\n')[0];
      expect(head, f).toMatch(/^# Interpretation \d+: \S/);
      expect(Number(/^# Interpretation (\d+):/.exec(head!)?.[1]), f).toBe(fileNumber(f));
    }
  });

  it('the index in docs/app.md lists every file in docs/app/ once, in order, with its heading’s title', () => {
    const lines = section(read(APP), '## Interpretations');
    expect(
      numbered(lines),
      'A numbered Interpretation is written in docs/app.md. To add one, create docs/app/NN-slug.md starting ' +
        '"# Interpretation NN: Title", with NN the next number, then add its row to the index table in docs/app.md.',
    ).toEqual([]);
    const rows = lines.flatMap((l) => {
      const m = /^\| (\d+) \| \[(.+)\]\(app\/([^)]+)\) \| (.+) \|$/.exec(l);
      return m ? [{ n: Number(m[1]), title: m[2]!, file: m[3]!, area: m[4]! }] : [];
    });
    expect(rows.map((r) => r.n)).toEqual(rows.map((_, i) => i + 1));
    expect(rows.map((r) => r.file)).toEqual(NOTE_FILES);
    for (const r of rows) {
      expect(fileNumber(r.file), r.file).toBe(r.n);
      expect(read(`${NOTES_DIR}/${r.file}`).split('\n')[0], r.file).toBe(`# Interpretation ${r.n}: ${r.title}`);
      expect(r.area.trim(), r.file).not.toBe('');
    }
  });

  it('every relative link in docs/app.md and docs/app/*.md reaches a file (and its heading, when it names one)', () => {
    const files = [APP, ...NOTE_FILES.map((f) => `${NOTES_DIR}/${f}`)];
    expect(describeBroken(files.flatMap(links))).toEqual([]);
  });
});

describe('the measurements beside the notes (docs/app/measurements/)', () => {
  it('the folder has its README', () => {
    expect(existsSync(join(ROOT, MEASURE_DIR, MEASURE_README))).toBe(true);
  });

  it('each file is named as a note is, titled with its number and title, linked from it and linking back', () => {
    expect(MEASURE_FILES.length).toBeGreaterThan(0);
    for (const f of MEASURE_FILES) {
      expect(NOTE_FILES, `${MEASURE_DIR}/${f} has no note docs/app/${f}`).toContain(f);
      const note = read(`${NOTES_DIR}/${f}`);
      const own = read(`${MEASURE_DIR}/${f}`);
      expect(own.split('\n')[0], f).toBe(note.split('\n')[0]!.replace(/^# Interpretation/, '# Measurements for Interpretation'));
      expect(note.includes(`](measurements/${f})`), `docs/app/${f} does not link to its measurements`).toBe(true);
      expect(own.includes(`](../${f})`), `${MEASURE_DIR}/${f} does not link back to its note`).toBe(true);
    }
  });

  it('every relative link in them reaches a file (and its heading, when it names one)', () => {
    const files = [MEASURE_README, ...MEASURE_FILES].map((f) => `${MEASURE_DIR}/${f}`);
    expect(describeBroken(files.flatMap(links))).toEqual([]);
  });

  it('no note carries a log under the old "Measured in Chromium" heading', () => {
    // A tripwire for the old marker, not a guard against every log: "Re-measured", "Checked in Chromium" and
    // lowercase forms pass, and a decision sentence that uses the words fails. Note 35's title says "measured in
    // Chromium" in lowercase; that note is itself the measurement record and stays whole.
    const inline = NOTE_FILES.filter((f) => /\bMeasured in Chromium\b/.test(read(`${NOTES_DIR}/${f}`)));
    expect(inline, `Move the log to ${MEASURE_DIR}/<the note's file name> and leave a link in the note.`).toEqual([]);
  });
});

describe('what cites the Interpretations', () => {
  it('every link anywhere to docs/app.md or docs/app/ resolves, anchors included', () => {
    const toNotes = SCANNED.filter((f) => f.endsWith('.md'))
      .flatMap(links)
      .filter((l) => l.path === APP || l.path === NOTES_DIR || l.path.startsWith(`${NOTES_DIR}/`));
    expect(toNotes.length).toBeGreaterThan(0);
    expect(describeBroken(toNotes)).toEqual([]);
  });

  it('a link to one note’s file, followed by "Interpretation N", names that note', () => {
    const bad: string[] = [];
    for (const file of SCANNED.filter((f) => f.endsWith('.md'))) {
      read(file)
        .split('\n')
        .forEach((text, i) => {
          for (const m of text.matchAll(/\]\(([^)\s]+)\),? Interpretations? (\d+)/g)) {
            const path = posix.normalize(posix.join(posix.dirname(file), m[1]!.split('#')[0]!));
            if (!path.startsWith(`${NOTES_DIR}/`)) continue;
            const n = fileNumber(posix.basename(path));
            if (n !== Number(m[2])) bad.push(`${file}:${i + 1}: links ${posix.basename(path)} but names Interpretation ${m[2]}`);
          }
        });
    }
    expect(bad).toEqual([]);
  });

  it('every "Interpretation N" names a note that exists, in the app’s list or, where it says so, engine.md’s', () => {
    const app = new Set(APP_NUMBERS);
    const engine = new Set(ENGINE_NUMBERS);
    const bad: string[] = [];
    let count = 0;
    for (const file of SCANNED) {
      const ownEngine = file === 'docs/engine.md' || file.startsWith('src/engine/');
      read(file)
        .split('\n')
        .forEach((text, i) => {
          for (const m of text.matchAll(/Interpretations? (\d+)((?:(?:,| to|,? and) \d+)*)/g)) {
            const before = text.slice(Math.max(0, m.index - 100), m.index);
            const e = before.lastIndexOf('engine.md');
            const a = Math.max(before.lastIndexOf('app.md'), before.search(/app\/\d+-[^)]*\)[^)]*$/));
            const inEngine = e >= 0 || a >= 0 ? e > a : ownEngine;
            // Every number of a list, and both ends of a range ("30 to 39, 48, 54 and 57").
            const nums = [m[1]!, ...[...m[2]!.matchAll(/\d+/g)].map((x) => x[0])].map(Number);
            for (const n of nums) {
              count++;
              if (!(inEngine ? engine : app).has(n)) {
                bad.push(`${file}:${i + 1}: Interpretation ${n} (${inEngine ? 'engine.md' : 'app'}) does not exist`);
              }
            }
          }
        });
    }
    expect(count).toBeGreaterThan(0);
    expect(bad).toEqual([]);
  });

  it('scans this repo only (no other worktree, no node_modules)', () => {
    expect(SCANNED.some((f) => f.includes('node_modules') || f.includes('/worktrees/'))).toBe(false);
    expect(SCANNED).toContain(APP);
  });
});
