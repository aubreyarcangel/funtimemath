/**
 * The pure parts of the identical-pages walk: which walks there are, which event
 * each runner state is answered with, how two records are compared, the report
 * and the options. No page, no files; tested in walk.test.js.
 *
 * A walk is one question (game, skill, stage, fact) in practice or in a check,
 * answered by one path on every part: `right`; `wrong-right` (wrong, then right
 * with the model in view); `wrong-twice` (wrong, then wrong again: the answer is
 * shown). A check moves on after the first wrong try, so both wrong paths end there.
 *
 * A record is one entry per walk: { id, game, skill, stage, fact (its item key),
 * kind, path, states, error? }, each state { name, markup, speech, said, maths, answer }:
 * hashes of the page markup and of the spoken prompt, the prompt's words, how
 * many pieces of maths the screen shows, and the answer the runner recorded on
 * the step into this state (as JSON; empty when it recorded none).
 */

export const KINDS = ['practice', 'check'];
export const PATHS = ['right', 'wrong-right', 'wrong-twice'];

/**
 * The plan-step rule a tree's walks are built by: the tree's own test kit's `questionStep` (`own`), so a change
 * to the planner's rule shows as a difference; for a tree from before the kit, this checkout's (`branch`).
 */
export function stepRuleFor(own, branch) {
  const rule = own ?? branch;
  if (!rule) throw new Error('no test kit (src/test-support/) to build plan steps by');
  return rule;
}

/**
 * Every walk of the skills in `catalogue` ([{ skill, game, stages, facts }]):
 * each stage, each fact, each kind, each path, in that order. `games` and
 * `skills`, when given, keep only those (both apply).
 */
export function planWalks(catalogue, { games = null, skills = null }) {
  for (const g of games ?? []) if (!catalogue.some((c) => c.game === g)) throw new Error(`unknown game ${g} (games: ${[...new Set(catalogue.map((c) => c.game))].join(', ')})`);
  for (const s of skills ?? []) if (!catalogue.some((c) => c.skill === s)) throw new Error(`unknown skill ${s}`);
  const walks = [];
  for (const c of catalogue) {
    if (games && !games.includes(c.game)) continue;
    if (skills && !skills.includes(c.skill)) continue;
    for (const stage of c.stages) {
      for (const fact of c.facts) {
        for (const kind of KINDS) for (const path of PATHS) walks.push({ game: c.game, skill: c.skill, stage, fact, kind, path });
      }
    }
  }
  return walks;
}

/** A walk's name: what the report and the record call it. */
export const walkId = (w, itemKey) => [w.game, w.skill, w.stage, itemKey, w.kind, w.path].join(' ');

/** A tap that is not `right`, and not below 0. */
const wrongFor = (right) => (right === 0 ? 1 : right - 1);

/**
 * The event that moves the runner on from `phase` along `path`, or null where
 * the walk ends (the celebration, moving on, or the last part's answer shown).
 * Every part is answered by the same path.
 */
export function nextEvent(phase, expected, path, now) {
  switch (phase.kind) {
    case 'present':
      return { type: 'presented', now };
    case 'ready':
      return { type: 'show' };
    case 'flash':
      return { type: 'flashEnded', now };
    case 'answer': {
      const right = expected[phase.part];
      const wrong = path === 'wrong-twice' || (path === 'wrong-right' && !phase.helped);
      return { type: 'tap', value: wrong ? wrongFor(right) : right, now };
    }
    case 'showAnswer':
      return phase.part + 1 < expected.length ? { type: 'next', now } : null;
    default:
      return null;
  }
}

/** A runner state's name in the report; parts and steps counted from 1. */
export function stateName(phase) {
  switch (phase.kind) {
    case 'present':
      return `${phase.part === undefined ? '' : `part ${phase.part + 1} `}present ${phase.step + 1}`;
    case 'answer':
      return `part ${phase.part + 1} ${phase.helped ? 'helped' : 'asked'}`;
    case 'showAnswer':
      return `part ${phase.part + 1} shown`;
    default:
      return phase.kind;
  }
}

/** What is compared at each state, and the field shown for it in the report. */
const COMPARED = [
  { what: 'markup', key: 'markup', shown: 'markup' },
  { what: 'speech', key: 'speech', shown: 'said' },
  { what: 'maths', key: 'maths', shown: 'maths' },
  { what: 'answer', key: 'answer', shown: 'answer' },
];

const where = (r) => ({ id: r.id, game: r.game, skill: r.skill, stage: r.stage, fact: r.fact, kind: r.kind, path: r.path });

/**
 * Every difference between two records: [{ id, game, skill, stage, fact, kind,
 * path, state, index, what, base, branch }], `what` one of walk, error, state,
 * markup, speech, maths, answer. A walk that throws the same on both sides is
 * no difference here: list those with `thrownWalks`. Within a walk the states are compared in order; where
 * their names part, that is one `state` difference and the rest of the walk is
 * not compared.
 */
export function diffRecords(base, branch) {
  const out = [];
  const a = new Map(base.map((r) => [r.id, r]));
  const b = new Map(branch.map((r) => [r.id, r]));
  const ids = [...a.keys(), ...[...b.keys()].filter((id) => !a.has(id))];
  for (const id of ids) {
    const ra = a.get(id);
    const rb = b.get(id);
    if (!ra || !rb) {
      out.push({ ...where(ra ?? rb), state: '-', index: -1, what: 'walk', base: ra ? 'walked' : 'not walked', branch: rb ? 'walked' : 'not walked' });
      const r = ra ?? rb;
      if (r.error) out.push({ ...where(r), state: '-', index: -1, what: 'error', base: ra?.error ?? '-', branch: rb?.error ?? '-' });
      continue;
    }
    const n = Math.max(ra.states.length, rb.states.length);
    for (let i = 0; i < n; i++) {
      const sa = ra.states[i];
      const sb = rb.states[i];
      if (sa?.name !== sb?.name) {
        out.push({ ...where(ra), state: sa?.name ?? sb.name, index: i, what: 'state', base: sa?.name ?? '-', branch: sb?.name ?? '-' });
        break;
      }
      for (const c of COMPARED) {
        if (sa[c.key] !== sb[c.key]) out.push({ ...where(ra), state: sa.name, index: i, what: c.what, base: sa[c.shown], branch: sb[c.shown] });
      }
    }
    if ((ra.error ?? null) !== (rb.error ?? null)) out.push({ ...where(ra), state: '-', index: -1, what: 'error', base: ra.error ?? '-', branch: rb.error ?? '-' });
  }
  return out;
}

/** Every walk that threw, side by side: [{ label, id, after (states walked), error }]. `trees`: [{ label, record }]. */
export function thrownWalks(trees) {
  return trees.flatMap((t) => t.record.filter((r) => r.error).map((r) => ({ label: t.label, id: r.id, after: r.states.length, error: r.error })));
}

/** The report of `thrown` (from thrownWalks), up to `limit` of them. */
export function thrownReport(thrown, limit) {
  if (thrown.length === 0) return 'No walk throws.';
  const lines = [`${plural(thrown.length, 'walk')} threw:`];
  for (const t of thrown.slice(0, limit)) lines.push(`  ${t.label}: ${t.id} · after ${plural(t.after, 'state')} · ${t.error}`);
  if (thrown.length > limit) lines.push(`  … ${thrown.length - limit} more not shown (--limit all shows every one).`);
  return lines.join('\n');
}

/**
 * Where two texts first differ, as a stretch of each around that place with
 * `context` characters before and after (and ends marked …); null when equal.
 * A differing stretch longer than `most` characters is cut at that length.
 * `at`: the index of the first character that differs.
 */
export function excerpt(a, b, context = 80, most = 4 * context) {
  if (a === b) return null;
  let at = 0;
  while (at < a.length && at < b.length && a[at] === b[at]) at++;
  // The end of the difference: walk back from both ends while they agree.
  let ea = a.length;
  let eb = b.length;
  while (ea > at && eb > at && a[ea - 1] === b[eb - 1]) {
    ea--;
    eb--;
  }
  const cut = (s, end) => {
    const from = Math.max(0, at - context);
    const to = Math.min(s.length, end + context, at + most);
    return `${from > 0 ? '…' : ''}${s.slice(from, to)}${to < s.length ? '…' : ''}`;
  };
  return { at, base: cut(a, ea), branch: cut(b, eb) };
}

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** A plain text table: columns padded to their widest cell. */
function textTable(rows) {
  const widths = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)));
  return rows.map((r) => r.map((c, i) => String(c).padEnd(widths[i])).join('  ').trimEnd()).join('\n');
}

/**
 * The report of `diffs`: their count, a table by game and skill, then each
 * difference (up to `limit`) by where it is, with both sides. A markup
 * difference carries `detail` ({ base, branch } excerpts) when the caller found it.
 */
export function report(diffs, { limit }) {
  if (diffs.length === 0) return 'Differences: none.';
  const lines = [`${plural(diffs.length, 'difference')}.`, ''];
  const groups = new Map();
  for (const d of diffs) {
    const k = `${d.game}\u0000${d.skill}`;
    const g = groups.get(k) ?? { game: d.game, skill: d.skill, n: 0, what: new Map() };
    g.n++;
    g.what.set(d.what, (g.what.get(d.what) ?? 0) + 1);
    groups.set(k, g);
  }
  lines.push(textTable([['game', 'skill', 'count', 'what'], ...[...groups.values()].map((g) => [g.game, g.skill, g.n, [...g.what].map(([w, n]) => `${w} ${n}`).join(', ')])]), '');
  for (const d of diffs.slice(0, limit)) {
    lines.push(`${[d.game, d.skill, d.stage, d.fact, d.kind, d.path].join(' ')} · ${d.index >= 0 ? `${d.index + 1} ${d.state}` : 'whole walk'} · ${d.what}`);
    const shown = d.detail ?? { base: d.base, branch: d.branch };
    lines.push(`  base:   ${shown.base}`, `  branch: ${shown.branch}`);
  }
  if (diffs.length > limit) lines.push(`… ${diffs.length - limit} more not shown (--limit all shows every one).`);
  return lines.join('\n');
}

export const USAGE = `Walks every question of the eight games through the session runner, and compares two builds:
the page markup, the spoken prompt, the maths shown and the answer recorded at every runner state.

  npm run walk -- [options]

Options:
  --base <git ref>   also walk that ref (in a temporary git worktree) and report every difference
  --games a,b        only these games (flash-frame, bond-builder, make-ten-mover, match-maker, steady-scale, many-ways, story-boxes, equal-cuts, bridge-builder)
  --skills a,b       only these skills
  --limit n|all      differences printed in full (default 40); the counts cover all of them
  --jobs n           worker threads walking at once (default: up to 4)
  --pass-on-diff     with --base: report differences, but exit 1 only when a walk throws (CI)
  --check-page       also draw every walk in happy-dom, and fail where the walk's own page
                     (tools/walk/page.ts) draws it otherwise: slow, for a change to that page
  --help

Each question (skill, stage, fact) is walked in practice and in a check, by three
paths on every part: right; wrong then right; wrong twice.

Exit code: 0 when nothing differs and no walk throws, on either side; 1 when
anything differs (not with --pass-on-diff) or a walk throws; 2 for a usage
error, or a --base ref that is not a commit or cannot be walked.`;

/**
 * The run's exit code for its differences and its walks that threw (thrownWalks): 1 when a walk threw on
 * either side, or anything differs and `passOnDiff` is not set; else 0.
 */
export function exitCode({ diffs, thrown }, { passOnDiff }) {
  return thrown.length > 0 || (!passOnDiff && diffs.length > 0) ? 1 : 0;
}

/** Parses argv into options; throws an Error with a one-line message on a bad option. */
export function parseArgs(argv) {
  const opts = { base: null, games: null, skills: null, limit: 40, jobs: null, passOnDiff: false, checkPage: false, help: false };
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
      case '--base':
        opts.base = value();
        break;
      case '--games':
        opts.games = list(value());
        break;
      case '--skills':
        opts.skills = list(value());
        break;
      case '--limit': {
        const v = value();
        opts.limit = v === 'all' ? Infinity : Number(v);
        if (!(opts.limit === Infinity || (Number.isInteger(opts.limit) && opts.limit >= 1))) throw new Error('--limit is a whole number of 1 or more, or all');
        break;
      }
      case '--jobs':
        opts.jobs = Number(value());
        if (!Number.isInteger(opts.jobs) || opts.jobs < 1) throw new Error('--jobs is a whole number of 1 or more');
        break;
      case '--check-page':
        opts.checkPage = true;
        break;
      case '--pass-on-diff':
        opts.passOnDiff = true;
        break;
      case '--help':
      case '-h':
        opts.help = true;
        break;
      default:
        throw new Error(`unknown option ${arg} (see --help)`);
    }
  }
  return opts;
}
