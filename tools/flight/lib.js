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

/** The bottom safe-area insets checked at each size besides 0: as the measure does at the phone sizes. */
export const INSETS = { '393x659': [34], '852x283': [21] };

export const USAGE = `Usage: npm run flight-check -- [options]

Plays sessions of two questions in Chromium (WebGL drawn in software) through the play break's
run-up and the whole flight to the rest card, at the four iPad and four phone sizes, and checks
each of the flight's screens: the 3D view fills the screen, the buttons are on the screen and
nothing covers them, the rainbow bar is on the screen, the rest card comes after the flight, and
the page logs no error; the tiger at the play break's stop is inside the screen with 8 px to spare,
and the constellation over the glide is on the screen and clear of the top bar. After its sessions,
each screen opens the hub and My sky and checks their buttons, constellations and Sky Tiger. A
screen whose only problems are waits that ran out is played once more. Each screen plays its sessions in a row ("keep going" on the rest card),
on a profile that has already finished as many sessions as the screen's place in the list (round
the five skies), so the screens between them fly every sky at the iPad and at the phone sizes;
each session's sky must be the next in order, the run-up's the same as its flight's. Exit code 1
on any problem, 2 on a usage error.

  --sizes WxH,...   only these sizes (default: the four iPad and the four phone sizes)
  --sessions N      sessions in a row at each screen (default 2)
  --from N          the first screen's profile has finished N sessions (default 0)
  --speed N         the flight's clock runs N times as fast (default 4)
  --shots DIR       a screenshot of each screen checked, in DIR (git-ignored: use shots/)
  --help            this text
`;

export class UsageError extends Error {}

export function parseArgs(argv) {
  const opts = { sizes: [...IPAD, ...PHONE], speed: 4, shots: null, help: false, sessions: 2, from: 0 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const value = () => {
      const v = argv[++i];
      if (v === undefined) throw new UsageError(`${a} needs a value.`);
      return v;
    };
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--sizes') {
      opts.sizes = value()
        .split(',')
        .map((s) => {
          const m = /^(\d+)x(\d+)$/.exec(s.trim());
          if (!m) throw new UsageError(`--sizes takes WxH,...: ${s}`);
          return { w: Number(m[1]), h: Number(m[2]) };
        });
    } else if (a === '--speed') {
      opts.speed = Number(value());
      if (!(opts.speed > 0 && opts.speed <= 20)) throw new UsageError('--speed takes a number from above 0 to 20.');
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
 * has already finished (`finished`): `from` for the first screen, then one more for each screen after it, so with
 * two sessions a screen the iPad's four screens fly all five skies between them, and so do the phone's.
 */
export function screens(sizes, from = 0) {
  return sizes.flatMap((s) => [0, ...(INSETS[`${s.w}x${s.h}`] ?? [])].map((inset) => ({ ...s, inset }))).map((s, i) => ({ ...s, finished: from + i }));
}

/** The sky the session after `finished` finished sessions flies through (as src/flight/sky-rule.ts, skyFor). */
export const skyAfter = (finished) => SKIES[finished % SKIES.length];

/**
 * The problems with the skies one screen's sessions flew: `seen` is, per session in order, the sky of its run-up and
 * of its flight (from the page's data-sky). Each session's must be the next sky after the one before, from the
 * screen's `finished`, and its run-up's the same as its flight's.
 */
export function skyProblems(name, seen, finished) {
  const out = [];
  seen.forEach((s, i) => {
    const want = skyAfter(finished + i);
    if (s.flight !== want) out.push(`${name} session ${i + 1}: flew ${s.flight ?? 'no sky'}, not ${want}`);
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
