/**
 * The pure parts of the measuring script: options, the list of screens, the
 * problem rules, the comparison of two builds and the text tables. No browser,
 * no files; tested in measure.test.js.
 *
 * A box is { x, y, w, h } in CSS px, as getBoundingClientRect gives it.
 */
import path from 'node:path';
import { COMMON_BOXES, DEFAULT_INSETS, DEFAULT_SKILLS, GAME_BOXES, GAME_DERIVED, KNOWN_STAGES, PHONE_SIZES, SIZES, SKILL_GAMES, SKILL_PLANS, STAGES, WORLDS } from './games.js';

/** Overlaps or edges within this many px are not counted: sub-pixel rounding, and boxes that only touch. */
export const SLACK = 0.5;

export const bottom = (b) => b.y + b.h;
export const right = (b) => b.x + b.w;

/** Whether two boxes overlap by more than `slack` both ways. */
export function meets(a, b, slack = SLACK) {
  if (!a || !b) return false;
  return a.x < right(b) - slack && b.x < right(a) - slack && a.y < bottom(b) - slack && b.y < bottom(a) - slack;
}

/** Whether a box reaches more than `slack` past any edge of the viewport. */
export function outside(b, vw, vh, slack = SLACK) {
  if (!b) return false;
  return b.x < -slack || b.y < -slack || right(b) > vw + slack || bottom(b) > vh + slack;
}

/** Boxes that hold the question: none may sit under the top bar, over the pad or over the character's drawing. */
const CONTENT = ['panel', 'drawing', 'written', 'work', 'same', 'halfTop', 'halfBottom', 'celebration'];

/**
 * The problem rules: no box in `boxes` (nor a pad key, with `keys`) may meet
 * the box `against` (`controls`: any of the top bar's controls). Being outside
 * the viewport is checked for every box, key and control.
 */
export const RULES = [
  { name: 'under the top bar', against: 'controls', boxes: [...CONTENT, 'pad'], keys: true },
  { name: 'over the pad', against: 'pad', boxes: CONTENT },
  { name: "over the character's drawing", against: 'characterDrawing', boxes: [...CONTENT, 'pad'], keys: true },
  { name: 'under the celebration card', against: 'celebration', boxes: ['panel', 'written', 'work', 'same'] },
  { name: 'over the = key', against: 'same', boxes: ['panel', 'written', 'work'] },
];

/**
 * The floors (owner, 2026-11-15): a `counter` under 12 px, or a small ten's counter
 * under 6 px, is too small to see. At the floor (to 0.1 px) is not a problem.
 */
export const FLOORS = { counter: 12, smallTenCounter: 6 };
/** A counter's name in a problem. */
const COUNTER_NAMES = { counter: 'counter', smallTenCounter: 'small ten' };

/** A screen's problems: [{ rule, what, detail }]. */
export function screenProblems(screen) {
  const out = [];
  const { w: vw, h: vh } = screen.viewport;
  const b = screen.boxes;
  for (const [name, box] of Object.entries(b)) {
    if (outside(box, vw, vh)) out.push({ rule: 'outside the screen', what: name, detail: `${fmtBox(box)} on ${vw}×${vh}` });
  }
  for (const k of screen.keys ?? []) {
    if (outside(k, vw, vh)) out.push({ rule: 'outside the screen', what: `key ${k.key}`, detail: `${fmtBox(k)} on ${vw}×${vh}` });
  }
  for (const c of screen.controls ?? []) {
    if (outside(c, vw, vh)) out.push({ rule: 'outside the screen', what: `top bar ${c.name}`, detail: `${fmtBox(c)} on ${vw}×${vh}` });
  }
  for (const [k, floor] of Object.entries(FLOORS)) {
    const d = screen[k];
    // To 0.1 px, as the report gives sizes: a counter that rounds to its floor is at it.
    if (typeof d === 'number' && Math.round(d * 10) / 10 < floor) out.push({ rule: 'too small', what: COUNTER_NAMES[k], detail: `${round(d)} px, under the ${floor} px floor` });
  }
  for (const t of screen.cutText ?? []) out.push({ rule: 'text past its line', what: `"${t.text}"`, detail: `${t.by} px too wide` });
  for (const rule of RULES) {
    const against =
      rule.against === 'controls'
        ? (screen.controls ?? []).map((c) => ({ label: `top bar ${c.name}`, box: c }))
        : b[rule.against]
          ? [{ label: rule.against, box: b[rule.against] }]
          : [];
    for (const { label, box } of against) {
      for (const name of rule.boxes) {
        if (name !== rule.against && meets(b[name], box)) out.push({ rule: rule.name, what: name, detail: `${fmtBox(b[name])} meets ${label} ${fmtBox(box)}` });
      }
      if (rule.keys) {
        for (const k of screen.keys ?? []) {
          if (meets(k, box)) out.push({ rule: rule.name, what: `key ${k.key}`, detail: `${fmtBox(k)} meets ${label} ${fmtBox(box)}` });
        }
      }
    }
  }
  return out;
}

const COUNTER_KEYS = Object.fromEntries(Object.entries(COUNTER_NAMES).map(([k, v]) => [v, k]));

/**
 * Sorts a run's too-small screens against the known list (KNOWN_SMALL in games.js).
 * A screen's too-small problem is taken off it when an entry names its skill, stage,
 * size, inset and counter, and it measures at least the entry's `least` (to 0.05 px).
 * Gives { screens, listed, stale }: the screens with those problems taken off; each entry
 * that took one off, with the sizes it saw; and a problem for each skill, stage and inset
 * of an entry that was measured with that counter and is nowhere under the floor.
 */
export function knownSmall(screens, known) {
  const covers = (e, s) => e.skills.includes(s.skill) && e.stages.includes(s.stage) && e.size === s.size && e.insets.includes(s.inset);
  const seen = new Map();
  const out = screens.map((s) => {
    const problems = s.problems.filter((p) => {
      if (p.rule !== 'too small') return true;
      const v = s[COUNTER_KEYS[p.what]];
      const e = known.find((k) => k.what === p.what && covers(k, s) && v >= k.least - 0.05);
      if (!e) return true;
      const got = seen.get(e) ?? { entry: e, least: v, most: v, ids: new Set() };
      got.ids.add(s.id);
      seen.set(e, { ...got, least: Math.min(got.least, v), most: Math.max(got.most, v) });
      return false;
    });
    return { ...s, problems };
  });
  const stale = [];
  for (const e of known) {
    const key = COUNTER_KEYS[e.what];
    for (const skill of e.skills) {
      for (const stage of e.stages) {
        for (const inset of e.insets) {
          const sizes = screens.filter((s) => covers({ ...e, skills: [skill], stages: [stage], insets: [inset] }, s) && typeof s[key] === 'number').map((s) => s[key]);
          if (sizes.length === 0 || Math.min(...sizes) < FLOORS[key]) continue;
          stale.push({ id: `${skill}|${stage}|${e.size}|i${inset}`, rule: 'no longer too small', what: e.what, detail: `listed as known small (${e.record}), now ${round(Math.min(...sizes))} px at the least` });
        }
      }
    }
  }
  return { screens: out, listed: known.filter((e) => seen.has(e)).map((e) => seen.get(e)), stale };
}

/**
 * The one line that sums up the known small screens a run measured, or null when it measured none:
 * how many screens and entries, each counter's range and the Interpretations (the entries are in
 * KNOWN_SMALL; --json has each one's sizes).
 */
export function knownSmallLine(listed) {
  if (listed.length === 0) return null;
  const screens = new Set(listed.flatMap((l) => [...l.ids])).size;
  const ranges = Object.values(COUNTER_NAMES).flatMap((what) => {
    const of = listed.filter((l) => l.entry.what === what);
    if (of.length === 0) return [];
    const least = Math.min(...of.map((l) => l.least));
    const most = Math.max(...of.map((l) => l.most));
    return [`${what} ${least === most ? round(least) : `${round(least)} to ${round(most)}`} px`];
  });
  const numbers = [...new Set(listed.map((l) => Number(/\d+/.exec(l.entry.record)[0])))].sort((a, b) => a - b);
  const records = numbers.length === 1 ? `Interpretation ${numbers[0]}` : `Interpretations ${numbers.slice(0, -1).join(', ')} and ${numbers.at(-1)}`;
  const entries = `${listed.length} ${listed.length === 1 ? 'entry' : 'entries'}`;
  return `Known small screens, accepted by the owner (they do not fail the run): ${screens} screens under ${entries} of KNOWN_SMALL (tools/measure/games.js): ${ranges.join(', ')} (${records}).`;
}

/** Whether two boxes differ by more than `tol` px in any of x, y, w, h (a missing box differs from a present one). */
export function boxesDiffer(a, b, tol) {
  if (!a || !b) return Boolean(a) !== Boolean(b);
  return ['x', 'y', 'w', 'h'].some((k) => Math.abs(a[k] - b[k]) > tol);
}

/**
 * The boxes in `steady` that change between the states of one question:
 * [{ rule, what, detail }]. A box is compared only across the states that have it.
 */
export function unsteady(states, steady, tol = 0.05) {
  const out = [];
  for (const name of steady) {
    const have = states.filter((s) => s.boxes[name]);
    if (have.length < 2) continue;
    const first = have[0];
    const other = have.find((s) => boxesDiffer(first.boxes[name], s.boxes[name], tol));
    if (other) {
      out.push({
        rule: 'changes between states',
        what: name,
        detail: `${first.state} ${fmtBox(first.boxes[name])}, ${other.state} ${fmtBox(other.boxes[name])}`,
      });
    }
  }
  return out;
}

/** Figures worked out from a screen: the gaps above and below the panel, the smallest key, and the game's own. */
export function derived(screen, game) {
  const b = screen.boxes;
  const out = {};
  if (b.panel && b.topbar) out.topbarToPanel = round(b.panel.y - bottom(b.topbar));
  if (b.panel && b.characterDrawing) out.panelToCharacter = round(b.characterDrawing.y - bottom(b.panel));
  const keys = screen.keys ?? [];
  if (keys.length > 0) out.smallestKey = round(Math.min(...keys.map((k) => Math.min(k.w, k.h))));
  for (const [k, v] of Object.entries(GAME_DERIVED[game]?.(b) ?? {})) out[k] = round(v);
  return out;
}

export const round = (n) => Math.round(n * 100) / 100;

/**
 * What differs between two runs, screen by screen: [{ id, what, base, branch }].
 * Boxes, keys (by key), the counters' diameters and the derived figures are compared;
 * a difference of `tol` px or less is not one.
 */
export function diffRuns(base, branch, tol) {
  const out = [];
  const byId = (list) => new Map(list.map((s) => [s.id, s]));
  const a = byId(base);
  const b = byId(branch);
  for (const id of new Set([...a.keys(), ...b.keys()])) {
    const sa = a.get(id);
    const sb = b.get(id);
    if (!sa || !sb) {
      out.push({ id, what: 'screen', base: sa ? 'measured' : 'not reached', branch: sb ? 'measured' : 'not reached' });
      continue;
    }
    for (const name of new Set([...Object.keys(sa.boxes), ...Object.keys(sb.boxes)])) {
      const x = sa.boxes[name] ?? null;
      const y = sb.boxes[name] ?? null;
      if (boxesDiffer(x, y, tol)) out.push({ id, what: name, base: fmtBox(x), branch: fmtBox(y) });
    }
    const ka = new Map((sa.keys ?? []).map((k) => [k.key, k]));
    const kb = new Map((sb.keys ?? []).map((k) => [k.key, k]));
    for (const key of new Set([...ka.keys(), ...kb.keys()])) {
      const x = ka.get(key) ?? null;
      const y = kb.get(key) ?? null;
      if (boxesDiffer(x, y, tol)) out.push({ id, what: `key ${key}`, base: fmtBox(x), branch: fmtBox(y) });
    }
    for (const what of COUNTERS) {
      if (numbersDiffer(sa[what], sb[what], tol)) out.push({ id, what, base: fmtNum(sa[what]), branch: fmtNum(sb[what]) });
    }
    const da = sa.derived ?? {};
    const db = sb.derived ?? {};
    for (const k of new Set([...Object.keys(da), ...Object.keys(db)])) {
      if (numbersDiffer(da[k], db[k], tol)) out.push({ id, what: k, base: fmtNum(da[k]), branch: fmtNum(db[k]) });
    }
  }
  return out;
}

function numbersDiffer(x, y, tol) {
  if (x === undefined || x === null || y === undefined || y === null) return (x ?? null) !== (y ?? null);
  return Math.abs(x - y) > tol;
}

export const fmtNum = (n) => (n === undefined || n === null ? '-' : String(Math.round(n * 10) / 10));
export const fmtBox = (b) => (b ? `${fmtNum(b.w)}×${fmtNum(b.h)} @${fmtNum(b.x)},${fmtNum(b.y)}` : '-');

/** A plain text table: columns padded to their widest cell. */
export function textTable(header, rows) {
  const all = [header, ...rows].map((r) => r.map((c) => String(c ?? '')));
  const widths = header.map((_, i) => Math.max(...all.map((r) => (r[i] ?? '').length)));
  const line = (r) => r.map((c, i) => c.padEnd(widths[i])).join('  ').trimEnd();
  return [line(all[0]), widths.map((w) => '-'.repeat(w)).join('  '), ...all.slice(1).map(line)].join('\n');
}

/** A state's name: flash, tap, asked, helped, part2 (or the game's name for it), part2-helped, ..., celebration. */
export function stateName(reached, parts = []) {
  if (reached.kind === 'answer') {
    const base = reached.part === 0 ? 'asked' : (parts[reached.part - 1] ?? `part${reached.part + 1}`);
    if (!reached.helped) return base;
    return reached.part === 0 ? 'helped' : `${base}-helped`;
  }
  if (reached.kind === 'tap') return reached.part === 0 ? 'tap' : `tap${reached.part + 1}`;
  return reached.kind;
}

/** The counters whose diameters a screen reports: one counter (within 100, the working frame's), and a small ten's. */
export const COUNTERS = ['counter', 'smallTenCounter'];

/**
 * The counters' diameters from the counters drawn, in drawing order ([{ width, smallTen }]: whether
 * it stands in a small ten): `counter` is the first one drawn that is not in a small ten, and
 * `smallTenCounter` the first in one, for a game that draws small tens (`hasSmallTens`).
 */
export function counterSizes(cells, hasSmallTens) {
  const first = (keep) => cells.find((c) => c.width > 0 && keep(c))?.width ?? null;
  const out = { counter: first((c) => !c.smallTen) };
  if (hasSmallTens) out.smallTenCounter = first((c) => c.smallTen);
  return out;
}

export const sizeKey = (s) => `${s.w}x${s.h}`;
export const jobId = (j) => `${j.skill}|${j.question}|${sizeKey(j.size)}|i${j.inset}|${j.world}`;

/** A question's name in the report: its scenario's, with the stage after an @ when it is not counters. */
export const questionName = (scenario, stage) => (stage === 'counters' ? scenario.name : `${scenario.name}@${stage}`);

/** The stages a skill has. */
export const stagesOf = (skill) => SKILL_PLANS[skill].stages ?? STAGES;

/** Every page to open: skill × stage it has × question × size × inset × world. */
export function planJobs(opts) {
  const jobs = [];
  for (const skill of opts.skills) {
    const plan = SKILL_PLANS[skill];
    const fact = opts.fact ? { ...plan.fact, ...opts.fact } : plan.fact;
    const scenarios = [{ name: 'question', fact, wrong: opts.wrong },...(opts.fact ? [] : (plan.also ?? []).map((s) => ({ wrong: opts.wrong, ...s })))];
    for (const stage of opts.stages.filter((st) => stagesOf(skill).includes(st))) {
      for (const scenario of scenarios) {
        for (const size of opts.sizes) {
          const insets = opts.insets ?? DEFAULT_INSETS[sizeKey(size)] ?? [0];
          for (const inset of insets) {
            for (const world of opts.worlds) jobs.push({ skill, game: SKILL_GAMES[skill], stage, scenario, question: questionName(scenario, stage), size, inset, world });
          }
        }
      }
    }
  }
  return jobs;
}

/** The pages of planJobs that ask the same question in the same world, together: each group is one walk, at every size. */
export function questionsOf(jobs) {
  const groups = new Map();
  for (const j of jobs) {
    const key = [j.skill, j.question, j.world].join('|');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(j);
  }
  return [...groups.values()];
}

/** The stages asked that a skill does not have: [{ skill, stages }], one entry per skill with any. */
export function skippedStages(opts) {
  return opts.skills.map((skill) => ({ skill, stages: opts.stages.filter((st) => !stagesOf(skill).includes(st)) })).filter((s) => s.stages.length > 0);
}

/** The one line that names what was skipped, or null when nothing was. */
export function skippedLine(skipped) {
  if (skipped.length === 0) return null;
  return `Skipped, a stage the skill does not have: ${skipped.map((s) => `${s.skill} (${s.stages.join(', ')})`).join('; ')}.`;
}

/**
 * The report's order of screens: by skill, then stage (in STAGES order), then question id;
 * within one question, the states stay in the order they were reached (sort is stable).
 */
export function screenOrder(a, b) {
  if (a.skill !== b.skill) return a.skill < b.skill ? -1 : 1;
  const sa = KNOWN_STAGES.indexOf(a.stage);
  const sb = KNOWN_STAGES.indexOf(b.stage);
  if (sa !== sb) return sa - sb;
  return a.job < b.job ? -1 : a.job > b.job ? 1 : 0;
}

const problemText = (p) => [p.id, p.rule, p.what, p.detail].join('|');

/**
 * The branch's problems, split by whether base has one with the same text (same
 * screen, rule, box and detail): `already` ones are on base too; `fresh` ones are new.
 */
export function classifyProblems(base, branch) {
  const onBase = new Set(base.map(problemText));
  return { fresh: branch.filter((p) => !onBase.has(problemText(p))), already: branch.filter((p) => onBase.has(problemText(p))) };
}

/**
 * The screenshot folder, as an absolute path: outside the repository at `root`,
 * or inside it only where `isIgnored(path of a file in it)` says git ignores it.
 */
export function checkShotsDir(dir, root, isIgnored, cwd) {
  const abs = path.resolve(cwd, dir);
  const rel = path.relative(root, abs);
  if (rel.startsWith('..') || path.isAbsolute(rel)) return abs;
  if (!isIgnored(path.join(abs, 'x.png'))) throw new Error(`${dir} is not git-ignored; put screenshots under shots/ (ignored) or outside the repository`);
  return abs;
}

/**
 * The rows of a contact sheet: every screen reached in any of the runs (one
 * skill, one world), once each, in the order the states were reached.
 */
export function sheetRows(runs) {
  const key = (s) => [s.scenario, s.size, s.inset, s.world, s.state].join('|');
  const rows = [];
  for (const run of runs) {
    // A screen only this run reached goes after the last shared one before it (at the end if none).
    let at = rows.length;
    for (const s of run) {
      const found = rows.findIndex((r) => key(r) === key(s));
      if (found >= 0) {
        at = found + 1;
        continue;
      }
      rows.splice(at, 0, s);
      at++;
    }
  }
  return rows;
}

/** The selectors the page measures for one game. */
export function selectorsFor(game) {
  const g = GAME_BOXES[game];
  return { boxes: { ...COMMON_BOXES, ...g.boxes }, lanes: g.lanes ?? {}, counter: g.counter, smallTen: g.smallTen ?? null, text: g.text ?? null };
}

export const USAGE = `Measures the real app in Chromium at iPad (or phone) sizes, and compares two builds.

  npm run measure -- [options]

Options:
  --skills a,b,c     skills to measure (default: ${DEFAULT_SKILLS.join(', ')})
  --all              all ${Object.keys(SKILL_PLANS).length} skills
  --sizes 1180x820,… sizes in CSS px (default: ${SIZES.map(sizeKey).join(', ')})
  --phone            the phone sizes instead: ${PHONE_SIZES.map(sizeKey).join(', ')}
  --insets 0,20,34   bottom safe-area insets for every size (default: 0, and 0, 20, 34 at 1024x768,
                     0, 34 at the phone held upright and 0, 21 sideways)
  --worlds rex,sparkle
  --stages a,b|all   the stages asked (default counters; all: ${STAGES.join(', ')}); a skill
                     without one is skipped and named in one line
  --stage counters   one stage (the same as --stages with one)
  --fact JSON        fields to change in each skill's question, e.g. '{"top":4,"bottom":7}'
  --wrong all|first|none   which parts get one wrong try before the right one (default all)
  --base <git ref>   also measure that ref (in a temporary git worktree) and print only what differs,
                     and which problems are new and which were already on base
  --tolerance px     differences up to this are not reported (default 0.05)
  --fail-on-diff     with --base: exit 1 when anything differs from it, too
  --shots <dir>      save screenshots (device scale 2) and contact sheets there; must be git-ignored
  --separate         a page of its own for every question at every size (slow), not one walk measured at
                     each: to check that both give the same; --shots does so too
  --json <file>      write every measurement there
  --table            print every screen's boxes (one block per question, a column per state; not with --base)
  --jobs n           pages measured at once (default: up to 4)
  --help

Exit code: 0 when nothing is wrong (a skipped stage and a known small screen are
not problems); 1 when a screen has a problem (one too small included) or a state
is not reached (with --base, only problems not
already on base count), or with --fail-on-diff anything differs from base; 2 for
a usage error, a --base ref that is not a commit, or one the measuring harness
cannot run on.`;

/** Parses argv into options; throws an Error with a one-line message on a bad option. */
export function parseArgs(argv) {
  const opts = {
    skills: DEFAULT_SKILLS,
    sizes: SIZES,
    insets: null,
    worlds: WORLDS,
    stages: ['counters'],
    fact: null,
    wrong: 'all',
    base: null,
    tolerance: 0.05,
    failOnDiff: false,
    shots: null,
    separate: false,
    json: null,
    table: false,
    jobs: null,
    help: false,
  };
  let phone = false;
  let sizes = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const value = () => {
      const v = argv[++i];
      if (v === undefined || v.startsWith('--')) throw new Error(`${arg} needs a value`);
      return v;
    };
    const list = (v) => {
      const items = v.split(',').map((s) => s.trim()).filter(Boolean);
      if (items.length === 0) throw new Error(`${arg} is empty: give at least one`);
      return items;
    };
    switch (arg) {
      case '--skills':
        opts.skills = list(value());
        break;
      case '--all':
        opts.skills = Object.keys(SKILL_PLANS);
        break;
      case '--sizes':
        sizes = true;
        opts.sizes = list(value()).map((s) => {
          const m = /^(\d+)x(\d+)$/.exec(s);
          if (!m) throw new Error(`a size is WIDTHxHEIGHT, not ${s}`);
          return { w: Number(m[1]), h: Number(m[2]) };
        });
        break;
      case '--insets':
        opts.insets = list(value()).map(Number);
        if (opts.insets.some((n) => !Number.isFinite(n) || n < 0)) throw new Error('insets are px of 0 or more');
        break;
      case '--worlds':
        opts.worlds = list(value());
        break;
      case '--stage':
        opts.stages = [value()];
        break;
      case '--stages': {
        const v = value();
        opts.stages = v === 'all' ? STAGES : [...new Set(list(v))];
        break;
      }
      case '--phone':
        phone = true;
        opts.sizes = PHONE_SIZES;
        break;
      case '--fact':
        try {
          opts.fact = JSON.parse(value());
        } catch {
          opts.fact = null;
        }
        if (opts.fact === null || typeof opts.fact !== 'object' || Array.isArray(opts.fact)) {
          throw new Error('--fact takes a JSON object, e.g. \'{"top":4,"bottom":7}\'');
        }
        break;
      case '--wrong':
        opts.wrong = value();
        if (!['all', 'first', 'none'].includes(opts.wrong)) throw new Error('--wrong is all, first or none');
        break;
      case '--base':
        opts.base = value();
        break;
      case '--tolerance':
        opts.tolerance = Number(value());
        if (!Number.isFinite(opts.tolerance) || opts.tolerance < 0) throw new Error('--tolerance is px of 0 or more');
        break;
      case '--fail-on-diff':
        opts.failOnDiff = true;
        break;
      case '--shots':
        opts.shots = value();
        break;
      case '--separate':
        opts.separate = true;
        break;
      case '--json':
        opts.json = value();
        break;
      case '--table':
        opts.table = true;
        break;
      case '--jobs':
        opts.jobs = Number(value());
        if (!Number.isInteger(opts.jobs) || opts.jobs < 1) throw new Error('--jobs is a whole number of 1 or more');
        break;
      case '--help':
      case '-h':
        opts.help = true;
        break;
      default:
        throw new Error(`unknown option ${arg} (see --help)`);
    }
  }
  for (const s of opts.skills) if (!SKILL_PLANS[s]) throw new Error(`unknown skill ${s} (see --help)`);
  for (const w of opts.worlds) if (!WORLDS.includes(w)) throw new Error(`unknown world ${w}`);
  for (const st of opts.stages) if (!KNOWN_STAGES.includes(st)) throw new Error(`unknown stage ${st} (the stages are ${KNOWN_STAGES.join(', ')}, or all)`);
  if (phone && sizes) throw new Error('--phone and --sizes both choose the sizes: give one');
  if (opts.fact) {
    for (const s of opts.skills) {
      const own = SKILL_PLANS[s].fact;
      if (opts.fact.kind !== undefined && opts.fact.kind !== own.kind) throw new Error(`${s} asks a "${own.kind}" question, not "${opts.fact.kind}"`);
      const fields = Object.keys(own).filter((k) => k !== 'kind');
      for (const k of Object.keys(opts.fact)) {
        if (k !== 'kind' && !fields.includes(k)) throw new Error(`${s}'s question has no "${k}" (it has ${fields.join(', ')})`);
      }
    }
  }
  if (opts.failOnDiff && !opts.base) throw new Error('--fail-on-diff needs --base: there is nothing to differ from');
  opts.warnings = opts.table && opts.base ? ['--table is ignored with --base: only differences are printed'] : [];
  if (!opts.help && planJobs(opts).length === 0) throw new Error(`nothing to measure${skippedStages(opts).length > 0 ? `: ${skippedLine(skippedStages(opts))}` : ''}`);
  return opts;
}
