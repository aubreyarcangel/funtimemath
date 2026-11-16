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
/** The bottom safe-area insets checked at each size besides 0: as the measure does at the phone sizes. */
export const INSETS = { '393x659': [34], '852x283': [21] };

export const USAGE = `Usage: npm run flight-check -- [options]

Plays a session of two questions in Chromium (WebGL drawn in software) through the play break's
run-up and the whole flight to the rest card, at the four iPad and four phone sizes, and checks
each of the flight's screens: the 3D view fills the screen, the buttons are on the screen and
nothing covers them, the rainbow bar is on the screen, the rest card comes after the flight, and
the page logs no error. Exit code 1 on any problem, 2 on a usage error.

  --sizes WxH,...   only these sizes (default: the four iPad and the four phone sizes)
  --speed N         the flight's clock runs N times as fast (default 4)
  --shots DIR       a screenshot of each screen checked, in DIR (git-ignored: use shots/)
  --help            this text
`;

export class UsageError extends Error {}

export function parseArgs(argv) {
  const opts = { sizes: [...IPAD, ...PHONE], speed: 4, shots: null, help: false };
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
    } else if (a === '--shots') opts.shots = value();
    else throw new UsageError(`Unknown option ${a}.`);
  }
  return opts;
}

/** Each screen to check: every size at inset 0, and the insets named for it. */
export function screens(sizes) {
  return sizes.flatMap((s) => [0, ...(INSETS[`${s.w}x${s.h}`] ?? [])].map((inset) => ({ ...s, inset })));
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

export const fmt = (b) => `${round(b.w)}×${round(b.h)} @${round(b.x)},${round(b.y)}`;
const round = (n) => Math.round(n * 10) / 10;
