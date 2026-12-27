/**
 * The flight check's pure parts (tools/flight/check.js): its arguments and the rules each screen
 * of the flight is held to. Tested by lib.test.js.
 */

export const IPAD = [
  { w: 1180, h: 820 },
  { w: 1024, h: 768 },
  { w: 820, h: 1180 },
  { w: 744, h: 1133 },
];
export const PHONE = [
  { w: 393, h: 659 },
  { w: 393, h: 852 },
  { w: 852, h: 393 },
  { w: 852, h: 283 },
];
/** The five skies in their order (src/flight/sky-rule.ts, SKIES; lib.test.js holds them equal). */
export const SKIES = ['cloudCanyon', 'aurora', 'cometShower', 'ringedPlanet', 'starWhale'];

/** What the tiger does, in its turns, and the sky of each act that is not the flight (sky-rule.ts, ACTS and ACT_SKY). */
export const ACTS = ['flight', 'starTracks', 'cloudPounce', 'moonDance'];
export const ACT_SKY = { starTracks: 'aurora', cloudPounce: 'cloudCanyon', moonDance: 'ringedPlanet' };
/**
 * How many sessions each screen's profile has finished, by size and inset, so that two sessions a screen play every act
 * at the iPad and at the phone sizes, the stones of Moon dance at the lowest screens, and the flight in all five skies.
 */
export const STARTS = { '1180x820': 0, '1024x768': 5, '820x1180': 7, '744x1133': 12, '393x659': 6, '393x659 i34': 15, '393x852': 4, '852x393': 13, '852x283': 8, '852x283 i21': 6 };

/** The bottom safe-area insets checked at each size besides 0: as the measure does at the phone sizes. */
export const INSETS = { '393x659': [34], '852x283': [21] };

export const USAGE = `Usage: npm run flight-check -- [options]

Plays sessions of two questions in Chromium (WebGL drawn in software) through the play break's
run-up and the whole flight, or the act that is next in turn, to the rest card, at the four iPad and four phone sizes, and checks
each of the flight's screens: the 3D view fills the screen, the buttons are on the screen and
nothing covers them, the rainbow bar is on the screen, the rest card comes after the flight, and
the page logs no error; the tiger at the play break's stop is inside the screen with 8 px to spare,
and the constellation over the glide is on the screen and clear of the top bar. After its sessions,
each screen opens the hub and My sky and checks their buttons, constellations and Sky Tiger. A
screen whose only problems are waits that ran out is played once more. Each screen plays its sessions in a row ("keep going" on the rest card),
on a profile that has already finished some sessions (lib.js, STARTS), so the screens between them
play all four acts at the iPad and at the phone sizes, and the flight in all five skies; each
session's act and sky must be the next in order, the run-up's sky the same as its act's. Before it
plays, each screen opens Sparkle's hub (seven games, then all eight) and Rex's (one), and checks that every tile,
with its drop, the suggestion's gold ring and star and its nudge at its largest, is on the screen
and clear of the top bar's buttons and name tag and of the character's box, its name whole in its
pill; after its sessions, Rex's hub again. Exit code 1 on any problem, 2 on a usage error.

  --sizes WxH,...   only these sizes (default: the four iPad and the four phone sizes)
  --sessions N      sessions in a row at each screen (default 2)
  --from N          the first screen's profile has finished N sessions, the next N+1, and so on
  --hub-only        only the hubs' tiles, as above, and no flight (no WebGL needed; seconds a screen)
  --shots DIR       a screenshot of each screen checked, in DIR (git-ignored: use shots/)
  --help            this text
`;

export class UsageError extends Error {}

export function parseArgs(argv) {
  const opts = { sizes: [...IPAD, ...PHONE], shots: null, help: false, sessions: 2, from: null, hubOnly: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const value = () => {
      const v = argv[++i];
      if (v === undefined) throw new UsageError(`${a} needs a value.`);
      return v;
    };
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--hub-only') opts.hubOnly = true;
    else if (a === '--sizes') {
      opts.sizes = value()
        .split(',')
        .map((s) => {
          const m = /^(\d+)x(\d+)$/.exec(s.trim());
          if (!m) throw new UsageError(`--sizes takes WxH,...: ${s}`);
          return { w: Number(m[1]), h: Number(m[2]) };
        });
    } else if (a === '--sessions' || a === '--from') {
      const n = Number(value());
      if (!Number.isInteger(n) || n < (a === '--from' ? 0 : 1) || n > 20) throw new UsageError(`${a} takes a whole number${a === '--from' ? ' from 0' : ' from 1'} to 20.`);
      opts[a.slice(2)] = n;
    } else if (a === '--shots') opts.shots = value();
    else throw new UsageError(`Unknown option ${a}.`);
  }
  return opts;
}

/**
 * Each screen to check: every size at inset 0, and the insets named for it; each with how many sessions its profile
 * has already finished (`finished`): from STARTS (a size not in it, its place in the list), or with `from` given, that
 * for the first screen and one more for each after it.
 * @param {{ w: number, h: number }[]} sizes
 * @param {number | null} [from]
 */
export function screens(sizes, from = null) {
  return sizes
    .flatMap((s) => [0, ...(INSETS[`${s.w}x${s.h}`] ?? [])].map((inset) => ({ ...s, inset })))
    .map((s, i) => ({ ...s, finished: from !== null ? from + i : (STARTS[`${s.w}x${s.h}${s.inset ? ` i${s.inset}` : ''}`] ?? i) }));
}

/** What the tiger does in the session after `finished` finished sessions, and in which sky (sky-rule.ts, actFor and skyFor). */
export const actAfter = (finished) => ACTS[finished % ACTS.length];
export const skyAfter = (finished) => ACT_SKY[actAfter(finished)] ?? SKIES[Math.floor(finished / ACTS.length) % SKIES.length];

/**
 * The problems with the skies one screen's sessions flew: `seen` is, per session in order, the sky of its run-up and
 * of its act (from the page's data-sky), and which act it was (data-act). Each session's must be the next sky after the one before, from the
 * screen's `finished`, and its run-up's the same as its flight's.
 */
export function skyProblems(name, seen, finished) {
  const out = [];
  seen.forEach((s, i) => {
    const want = skyAfter(finished + i);
    if (s.flight !== want) out.push(`${name} session ${i + 1}: flew ${s.flight ?? 'no sky'}, not ${want}`);
    if (s.act !== actAfter(finished + i)) out.push(`${name} session ${i + 1}: played ${s.act ?? 'no act'}, not ${actAfter(finished + i)}`);
    if (s.runUp !== s.flight) out.push(`${name} session ${i + 1}: the run-up showed ${s.runUp ?? 'no sky'}, the flight ${s.flight ?? 'no sky'}`);
  });
  return out;
}

const HALF = 0.5;

/**
 * The problems on one screen of the flight. `seen` is what the page reported: the view's box,
 * and for each control its box and whether the point at its centre hits it (`hit`).
 * - the 3D view fills the screen (within half a pixel);
 * - every control is wholly on the screen and nothing covers its centre.
 */
export function screenProblems(name, seen, viewport) {
  const out = [];
  if (!seen.view) out.push(`${name}: no 3D view on the screen`);
  else {
    const v = seen.view;
    if (Math.abs(v.x) > HALF || Math.abs(v.y) > HALF || Math.abs(v.w - viewport.w) > HALF || Math.abs(v.h - viewport.h) > HALF) {
      out.push(`${name}: the 3D view does not fill the screen (${fmt(v)} on ${viewport.w}×${viewport.h})`);
    }
  }
  for (const [control, c] of Object.entries(seen.controls)) {
    if (!c) {
      out.push(`${name}: no ${control}`);
      continue;
    }
    const b = c.box;
    if (b.x < -HALF || b.y < -HALF || b.x + b.w > viewport.w + HALF || b.y + b.h > viewport.h + HALF) out.push(`${name}: ${control} off the screen (${fmt(b)})`);
    else if (!c.hit) out.push(`${name}: ${control} covered at its centre`);
  }
  return out;
}

const overlap = (a, b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > HALF && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > HALF;

/**
 * The problems with pieces that must stand wholly on the screen, `margin` px inside its edges, and clear of the
 * screen's controls (`avoid`, boxes by name): the constellation over the flight's glide, My sky's shapes and its tiger
 * (issue #117). A piece that is null was not on the page.
 */
export function boxProblems(name, boxes, viewport, avoid = {}, margin = 0) {
  const out = [];
  for (const [piece, b] of Object.entries(boxes)) {
    if (!b) {
      out.push(`${name}: no ${piece}`);
      continue;
    }
    if (b.x < margin - HALF || b.y < margin - HALF || b.x + b.w > viewport.w - margin + HALF || b.y + b.h > viewport.h - margin + HALF) {
      out.push(`${name}: ${piece} not wholly on the screen${margin ? ` with ${margin} px to spare` : ''} (${fmt(b)})`);
    }
    for (const [control, c] of Object.entries(avoid)) if (c && overlap(b, c)) out.push(`${name}: ${piece} (${fmt(b)}) over ${control} (${fmt(c)})`);
  }
  return out;
}

export const fmt = (b) => `${round(b.w)}×${round(b.h)} @${round(b.x)},${round(b.y)}`;
const round = (n) => Math.round(n * 10) / 10;

/** No reach outside a box on any side. */
export const NO_REACH = { top: 0, right: 0, bottom: 0, left: 0 };

/** The most of several reaches, side by side. */
export const widest = (...reaches) => Object.fromEntries(Object.keys(NO_REACH).map((k) => [k, Math.max(...reaches.map((r) => r[k]))]));

/**
 * How far a computed `box-shadow` reaches outside its box on each side, in px: the most over its outer shadows of
 * the spread and blur, moved by the offset. Inset shadows reach nowhere outside; `none` reaches nowhere.
 */
export function shadowReach(css) {
  if (!css || css === 'none') return { ...NO_REACH };
  const shadows = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i <= css.length; i++) {
    const c = css[i];
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if ((c === ',' && depth === 0) || i === css.length) {
      shadows.push(css.slice(start, i));
      start = i + 1;
    }
  }
  const out = { ...NO_REACH };
  for (const s of shadows) {
    if (/\binset\b/.test(s)) continue;
    const [x = 0, y = 0, blur = 0, spread = 0] = (s.replace(/[a-z]+\([^)]*\)/gi, ' ').match(/-?[\d.]+(?=px|\b)/g) ?? []).map(Number);
    const r = spread + blur;
    out.top = Math.max(out.top, r - y);
    out.bottom = Math.max(out.bottom, r + y);
    out.left = Math.max(out.left, r - x);
    out.right = Math.max(out.right, r + x);
  }
  return out;
}

/** How far a piece (`x, y, w, h` in its box's own px, from the box's top left) reaches outside a box `w` × `h`. */
export const pieceReach = (piece, w, h) => ({
  top: Math.max(0, -piece.y),
  right: Math.max(0, piece.x + piece.w - w),
  bottom: Math.max(0, piece.y + piece.h - h),
  left: Math.max(0, -piece.x),
});

/** The turn of a computed `transform` (`none` or `matrix(a, b, c, d, e, f)`), in radians. */
export function angleOf(transform) {
  const m = /^matrix\(([^)]+)\)$/.exec(transform ?? '');
  if (!m) return 0;
  const [a, b] = m[1].split(',').map(Number);
  return Math.atan2(b, a);
}

/**
 * The screen's box round a piece as drawn, with everything it wears outside its own edges: a box `w` × `h` (its own
 * px), turned by `angle` about its centre (`cx`, `cy` on the screen), with `reach` outside it on each side, the whole
 * grown `grow` times about the centre (a hub tile's nudge). Its corners are taken square, so the box is never smaller
 * than the drawing.
 */
export function dressedBox({ cx, cy, w, h, angle = 0, reach = NO_REACH, grow = 1 }) {
  const xs = [-w / 2 - reach.left, w / 2 + reach.right].map((v) => v * grow);
  const ys = [-h / 2 - reach.top, h / 2 + reach.bottom].map((v) => v * grow);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const pts = xs.flatMap((x) => ys.map((y) => [cx + x * cos - y * sin, cy + x * sin + y * cos]));
  const left = Math.min(...pts.map((p) => p[0]));
  const top = Math.min(...pts.map((p) => p[1]));
  return { x: left, y: top, w: Math.max(...pts.map((p) => p[0])) - left, h: Math.max(...pts.map((p) => p[1])) - top };
}

/** The most the suggested tile grows in its nudge (src/app/styles.css, @keyframes nudge; lib.test.js holds them equal). */
export const NUDGE = 1.05;

/**
 * The problems with a hub's tiles (Interpretation 70): each tile as drawn (`seen.tiles`, as the page reported it: its
 * own size, centre and turn, its computed box-shadow, the box of its suggestion star in its own px or null, and
 * whether it is the suggestion), with its drop, its gold ring and star, and the suggestion's nudge at its largest,
 * must be wholly on the screen and clear of the top bar's buttons and name tag and of the character's box (`seen.avoid`);
 * and its written name must be whole in its pill (`cut`: whether the page found it cut off).
 */
export function hubProblems(name, seen, viewport) {
  const boxes = {};
  for (const t of seen.tiles) {
    const reach = widest(shadowReach(t.shadow), t.star ? pieceReach(t.star, t.w, t.h) : NO_REACH);
    boxes[t.name] = dressedBox({ cx: t.cx, cy: t.cy, w: t.w, h: t.h, angle: angleOf(t.transform), reach, grow: t.highlighted ? NUDGE : 1 });
  }
  const out = boxProblems(name, boxes, viewport, seen.avoid);
  for (const t of seen.tiles) if (t.cut) out.push(`${name}: ${t.name}: its name is cut off in its pill`);
  for (const [k, b] of Object.entries(seen.avoid)) if (!b) out.push(`${name}: no ${k}`);
  return { boxes, problems: out };
}
