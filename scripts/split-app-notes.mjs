#!/usr/bin/env node
/**
 * Splits the numbered Interpretations of docs/app.md into one file each under docs/app/, and puts an index in
 * their place (issue #57). Plain Node, no dependencies.
 *
 *   node scripts/split-app-notes.mjs [--from <file>]     split: write docs/app/NN-slug.md and the new docs/app.md
 *   node scripts/split-app-notes.mjs --dry-run [--from <file>] [--out <dir>]
 *                                                        write the result under <dir> (a copy of the docs tree's
 *                                                        shape) instead of docs/, and print sizes
 *   node scripts/split-app-notes.mjs --verify <old-file> one-time proof on the committed result: every note in
 *                                                        docs/app/ is its text in <old-file> byte for byte once
 *                                                        link targets are normalised, and docs/app.md is <old-file>
 *                                                        with only the numbered list replaced by the index
 *
 * <old-file> is the pre-split docs/app.md, e.g. `git show <base>:docs/app.md > /tmp/app.old.md`, so no second copy
 * of the notes stays in the repo.
 *
 * Idempotent and deterministic: the output depends only on the input text; run on a docs/app.md that is already
 * split, it changes nothing and says so. It stops, changing nothing, on anything it does not understand: an
 * unnumbered line in the list, a duplicate or missing number, a note without a bold title, a link it cannot
 * place, a note with no entry in AREAS, or a file already in docs/app/ that it would not write.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const APP = 'docs/app.md';
const NOTES_DIR = 'docs/app';
const SECTION = '## Interpretations';
const INDEX_LEAD = 'Each is in its own file in [app/](app/), named by its number, which never changes.';
const INDEX_HEAD = ['| No. | Interpretation | Concerns |', '| --- | --- | --- |'];

/** The game or area each note concerns, by number. A new note needs a line here, or the split stops. */
export const AREAS = {
  1: 'Sessions', 2: 'Sessions', 3: 'Hub', 4: 'Scope', 5: 'Voice',
  6: 'Flash frame', 7: 'Sessions', 8: 'Pictures', 9: 'Saving', 10: 'Collection',
  11: 'Sessions', 12: 'Sessions', 13: 'Rest card', 14: 'Rest card', 15: 'Play break',
  16: 'Collection', 17: 'Rest card', 18: 'Collection', 19: 'Collection', 20: 'Collection',
  21: 'Bond builder', 22: 'Bond builder', 23: 'Bond builder', 24: 'Bond builder', 25: 'Bond builder',
  26: 'Bond builder', 27: 'Bond builder', 28: 'Bond builder', 29: 'Theme', 30: 'Hub',
  31: 'Sessions', 32: 'Make-ten mover', 33: 'Make-ten mover', 34: 'Make-ten mover', 35: 'Make-ten mover',
  36: 'Make-ten mover', 37: 'Make-ten mover', 38: 'Make-ten mover', 39: 'Make-ten mover', 40: 'Hub',
  41: 'Voice, all games', 42: 'Pictures, all games', 43: 'Make-ten mover', 44: 'All games', 45: 'Bond builder',
  46: 'Make-ten mover', 47: 'Grown-up', 48: 'Make-ten mover', 49: 'Grown-up', 50: 'Flash frame',
  51: 'Theme', 52: 'Voice', 53: 'Match maker', 54: 'Make-ten mover', 55: 'Make-ten mover',
  56: 'Theme, question screens', 57: 'Make-ten mover', 58: 'Make-ten mover', 59: 'Make-ten mover', 60: 'Match maker',
};

class SplitError extends Error {}
const fail = (msg) => {
  throw new SplitError(msg);
};

/** GitHub's heading anchor: lower case, punctuation dropped, spaces to hyphens. */
export function anchorOf(heading) {
  return heading
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-');
}

export function headingAnchors(text) {
  const seen = new Map();
  const out = new Set();
  let fence = false;
  for (const line of text.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    const m = !fence && /^#{1,6}\s+(.*?)\s*#*\s*$/.exec(line);
    if (!m) continue;
    const base = anchorOf(m[1].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1'));
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    out.add(n === 0 ? base : `${base}-${n}`);
  }
  return out;
}

/** The parts of a pre-split docs/app.md: what comes before the numbered list, the notes, what comes after. */
export function parse(text) {
  if (text.includes('\r')) fail('docs/app.md has carriage returns; expected \\n line ends only');
  if (!text.endsWith('\n')) fail('docs/app.md does not end with a newline');
  const lines = text.slice(0, -1).split('\n');
  const starts = lines.flatMap((l, i) => (l === SECTION ? [i] : []));
  if (starts.length !== 1) fail(`expected exactly one "${SECTION}" heading, found ${starts.length}`);
  const sec = starts[0];
  let end = lines.findIndex((l, i) => i > sec && /^#{1,2} /.test(l));
  if (end < 0) end = lines.length;

  const first = lines.findIndex((l, i) => i > sec && i < end && /^\d+\. /.test(l));
  if (first < 0) return { split: isSplit(lines.slice(sec, end)) };
  for (let i = sec + 1; i < first; i++) {
    if (/^\s*([-*+]|\d+[.)])\s/.test(lines[i])) fail(`line ${i + 1}: a list item before the first numbered note`);
  }

  const notes = [];
  let last = first; // index of the last non-blank line that belongs to a note
  for (let i = first; i < end; i++) {
    const line = lines[i];
    const m = /^(\d+)\. /.exec(line);
    if (m) {
      notes.push({ number: Number(m[1]), lines: [line], line: i + 1 });
      last = i;
    } else if (line.trim() === '') {
      notes.at(-1).lines.push(line);
    } else if (/^\s/.test(line)) {
      notes.at(-1).lines.push(line);
      last = i;
    } else {
      fail(`line ${i + 1}: not a numbered note and not indented under one: ${JSON.stringify(line.slice(0, 80))}`);
    }
  }

  const seen = new Set();
  notes.forEach((n, i) => {
    if (seen.has(n.number)) fail(`line ${n.line}: duplicate Interpretation ${n.number}`);
    seen.add(n.number);
    if (n.number !== i + 1) fail(`line ${n.line}: Interpretation ${n.number} where ${i + 1} was expected (a gap or out of order)`);
    while (n.lines.at(-1).trim() === '') n.lines.pop();
    n.text = n.lines.join('\n') + '\n';
    const t = /^\d+\. \*\*(.+?)\*\*/.exec(n.lines[0]);
    if (!t) fail(`line ${n.line}: Interpretation ${n.number} does not start with a bold title`);
    n.title = t[1];
  });

  return {
    split: false,
    before: lines.slice(0, first).join('\n') + '\n',
    notes,
    after: lines.slice(last + 1).join('\n') + '\n',
  };
}

function isSplit(sectionLines) {
  return sectionLines.some((l) => /^\| \d+ \| \[.*\]\(app\/[^)]+\.md\) \|/.test(l));
}

/** The title for the heading and the index: the bold title without its closing full stop or trailing aside. */
export function shortTitle(bold) {
  let t = bold.trim().replace(/[.:]$/, '').trim();
  if (t.endsWith(')')) {
    let depth = 0;
    for (let i = t.length - 1; i >= 0; i--) {
      if (t[i] === ')') depth++;
      else if (t[i] === '(' && --depth === 0) {
        const head = t.slice(0, i).trim();
        if (head) t = head;
        break;
      }
    }
  }
  if (t.includes('|')) fail(`a title holds "|", which would break the index table: ${t}`);
  return t;
}

export function slugOf(title, max = 48) {
  const s = title
    .toLowerCase()
    .replace(/[`'’"“”]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  if (!s) fail(`no slug can be made from the title ${JSON.stringify(title)}`);
  if (s.length <= max) return s;
  const words = s.slice(0, max + 1).split('-');
  if (words.length > 1) words.pop(); // a cut word
  while (words.length > 1 && TRAILING.has(words.at(-1))) words.pop();
  return words.join('-');
}

/** Small words a shortened slug does not end on. */
const TRAILING = new Set(['a', 'an', 'the', 'is', 'are', 'of', 'in', 'on', 'to', 'and', 'or', 'by', 'for', 'with', 'after', 'before', 'only']);

const LINK = /(\]\()([^)\s]+)((?:\s+"[^"]*")?\))/g;

/**
 * Rewrites the target of every inline link in text that moves from `fromDir` to `toDir` (repo-relative), so it
 * still points at the same file; `#anchor` links into app.md become `../app.md#anchor`. Nothing else changes.
 */
export function moveLinks(text, fromDir, toDir, appAnchors, root = ROOT) {
  if (/^\s*\[[^\]]+\]:\s/m.test(text)) fail('a reference-style link definition; only inline links are handled');
  if (/\b(href|src)\s*=/.test(text)) fail('an HTML link or image; only inline Markdown links are handled');
  return text.replace(LINK, (all, open, target, close) => {
    if (/^[a-z][a-z0-9+.-]*:/i.test(target)) return all;
    if (target.startsWith('/')) fail(`a root-relative link ${target}; not handled`);
    const hash = target.indexOf('#');
    const path = hash < 0 ? target : target.slice(0, hash);
    const frag = hash < 0 ? '' : target.slice(hash);
    if (!path) {
      if (!appAnchors.has(frag.slice(1))) fail(`the link ${target} names no heading of ${APP}`);
      return open + posix.relative(toDir, posix.join(fromDir, posix.basename(APP))) + frag + close;
    }
    const abs = posix.normalize(posix.join(fromDir, path));
    if (abs.startsWith('..')) fail(`the link ${target} leaves the repo`);
    if (!existsSync(join(root, abs))) fail(`the link ${target} names ${abs}, which does not exist`);
    let rel = posix.relative(toDir, abs) || '.';
    if (path.endsWith('/') && !rel.endsWith('/')) rel += '/';
    return open + rel + frag + close;
  });
}

/** Every link target in text, resolved from dir to a repo path, with its fragment. */
export function normaliseLinks(text, dir) {
  return text.replace(LINK, (all, open, target, close) => {
    if (/^[a-z][a-z0-9+.-]*:/i.test(target)) return all;
    const hash = target.indexOf('#');
    const path = hash < 0 ? target : target.slice(0, hash);
    const frag = hash < 0 ? '' : target.slice(hash);
    const abs = path ? posix.normalize(posix.join(dir, path)).replace(/\/$/, '') : APP;
    return `${open}<${abs}>${frag}${close}`;
  });
}

/** The whole result, as { path: text }, from the text of a pre-split docs/app.md. */
export function build(text) {
  const parsed = parse(text);
  if (parsed.split) return null;
  const { before, notes, after } = parsed;
  const appAnchors = headingAnchors(before + after);
  const width = Math.max(2, String(notes.length).length);
  const missing = notes.filter((n) => !AREAS[n.number]).map((n) => n.number);
  if (missing.length) fail(`no AREAS entry for Interpretation ${missing.join(', ')}; add one in scripts/split-app-notes.mjs`);
  const extra = Object.keys(AREAS).map(Number).filter((k) => k > notes.length);
  if (extra.length) fail(`AREAS names Interpretation ${extra.join(', ')}, which docs/app.md does not have`);

  const files = {};
  const rows = [];
  const names = new Set();
  for (const n of notes) {
    const title = shortTitle(n.title);
    const name = `${String(n.number).padStart(width, '0')}-${slugOf(title)}.md`;
    if (names.has(name)) fail(`two notes would both be ${name}`);
    names.add(name);
    const body = moveLinks(n.text, 'docs', NOTES_DIR, appAnchors);
    files[`${NOTES_DIR}/${name}`] = `# Interpretation ${n.number}: ${title}\n\n${body}`;
    rows.push(`| ${n.number} | [${title}](app/${name}) | ${AREAS[n.number]} |`);
  }
  const index = [INDEX_LEAD, '', ...INDEX_HEAD, ...rows].join('\n') + '\n';
  files[APP] = before + index + after;
  return files;
}

function existingNotes(dir) {
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.md')).sort() : [];
}

function write(files, outRoot) {
  const planned = new Set(Object.keys(files).filter((p) => p.startsWith(NOTES_DIR + '/')).map((p) => posix.basename(p)));
  const stray = existingNotes(join(outRoot, NOTES_DIR)).filter((f) => !planned.has(f));
  if (stray.length) fail(`${NOTES_DIR}/ already holds ${stray.join(', ')}, which this split would not write; remove them first`);
  let changed = 0;
  for (const [p, text] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
    const abs = join(outRoot, p);
    if (existsSync(abs) && readFileSync(abs, 'utf8') === text) continue;
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, text);
    changed++;
  }
  return changed;
}

/** The one-time proof against the pre-split file. Returns a list of problems; empty means proved. */
export function verify(oldText, root = ROOT) {
  const problems = [];
  const old = parse(oldText);
  if (old.split) return ['the old file is already split'];
  const app = readFileSync(join(root, APP), 'utf8');
  if (!app.startsWith(old.before)) problems.push(`${APP}: the text before the index is not the old text before the list`);
  if (!app.endsWith(old.after)) problems.push(`${APP}: the text after the index is not the old text after the list`);
  if (app !== build(oldText)[APP]) problems.push(`${APP}: the index is not the one this split makes from the old file`);
  const dir = join(root, NOTES_DIR);
  const files = existingNotes(dir);
  const byNumber = new Map(files.map((f) => [Number(/^(\d+)-/.exec(f)?.[1]), f]));
  if (files.length !== old.notes.length) problems.push(`${NOTES_DIR}/ has ${files.length} files; the old list has ${old.notes.length} notes`);
  for (const n of old.notes) {
    const f = byNumber.get(n.number);
    if (!f) {
      problems.push(`Interpretation ${n.number}: no file`);
      continue;
    }
    const text = readFileSync(join(dir, f), 'utf8');
    const head = `# Interpretation ${n.number}: ${shortTitle(n.title)}\n\n`;
    if (!text.startsWith(head)) problems.push(`${f}: does not start with ${JSON.stringify(head.trim())}`);
    const body = text.slice(head.length);
    if (normaliseLinks(body, NOTES_DIR) !== normaliseLinks(n.text, 'docs')) {
      let i = 0;
      const a = normaliseLinks(n.text, 'docs');
      const b = normaliseLinks(body, NOTES_DIR);
      while (i < a.length && a[i] === b[i]) i++;
      problems.push(`${f}: differs from the old note at character ${i}: old ${JSON.stringify(a.slice(i, i + 40))}, new ${JSON.stringify(b.slice(i, i + 40))}`);
    }
  }
  return problems;
}

function main(argv) {
  const opt = (name) => {
    const i = argv.indexOf(name);
    return i < 0 ? undefined : argv[i + 1] ?? fail(`${name} needs a value`);
  };
  const verifyFrom = opt('--verify');
  if (verifyFrom) {
    const problems = verify(readFileSync(resolve(verifyFrom), 'utf8'));
    for (const p of problems) console.error(`not proved: ${p}`);
    if (problems.length) return 1;
    console.log(`proved: every note in ${NOTES_DIR}/ is its text in ${verifyFrom} once link targets are normalised, and ${APP} keeps the rest unchanged`);
    return 0;
  }
  const from = opt('--from') ?? join(ROOT, APP);
  const files = build(readFileSync(resolve(from), 'utf8'));
  if (!files) {
    console.log(`${from} is already split: nothing to do (to split again, pass --from <the pre-split docs/app.md>)`);
    return 0;
  }
  const dry = argv.includes('--dry-run');
  const out = dry ? resolve(opt('--out') ?? fail('--dry-run needs --out <dir>')) : ROOT;
  const changed = write(files, out);
  const sizes = Object.entries(files).filter(([p]) => p !== APP).map(([, t]) => Buffer.byteLength(t)).sort((a, b) => a - b);
  console.log(`${Object.keys(files).length - 1} notes and ${APP} under ${relative(process.cwd(), out) || '.'}; ${changed} file(s) written or changed`);
  console.log(`note sizes: smallest ${sizes[0]}, median ${sizes[Math.floor(sizes.length / 2)]}, largest ${sizes.at(-1)} bytes; ${APP} ${Buffer.byteLength(files[APP])} bytes; total ${sizes.reduce((a, b) => a + b, 0) + Buffer.byteLength(files[APP])} bytes`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    if (!(e instanceof SplitError)) throw e;
    console.error(`split-app-notes: ${e.message}`);
    process.exitCode = 1;
  }
}
