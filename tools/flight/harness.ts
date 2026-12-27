/**
 * The flight check's harness, for tools/flight/check.js only: the real app, with its real
 * stylesheets and the real flight, on a fixed session of two questions with the play break
 * between them. Vite serves it from this checkout; it is not part of the build and is never
 * deployed. It uses the seams the app's own tests use (a fixed plan, a memory store, a silent
 * speaker) and one of its own: the flight's clock is the harness's.
 *
 * URL parameters: inset (the bottom safe-area inset in px), clock=frames (the check's: the flight's clock moves
 * FRAME_MS on for each frame drawn, however long the frame took, and stands still while `__flight` holds it, so the
 * same moments are looked at on any machine), clock=manual (the flight's clock stands still until
 * `__flight.advance(ms)` moves it on, a frame at a time: for screenshots of a given moment), pixels (the canvas's
 * pixels for each CSS px, in place of the screen's own: few of them draw fast in software, and what is checked, the
 * boxes, the draw calls and the shaders, is the same),
 * finished (Rex has already finished this many sessions, which chooses the sky: sky-rule.ts), stars (Rex and Sparkle
 * already have this many constellations, in roster order and round again: for stills of My sky), flight=none (no flight,
 * as where it cannot be drawn: for stills of the rest card's constellation).
 * `__flight.busiest` is the most the flight drew in one frame since `__flight.resetBusiest()`.
 */
import '../../src/app/styles.css';
import '../../src/app/grown-up.css';
import '../../src/app/acts.css';
import '../../src/app/phone.css';
import { createApp } from '../../src/app/app';
import { ROSTER_KEY } from '../../src/app/roster';
import { KEEPS_BOTH, fakeSpeech, questionStep, seeQuestion } from '../../src/app/test-support';
import { canDraw3d } from '../../src/flight/api';
import { createChildState, createMemoryStorage, serialize } from '../../src/engine';
import { CONSTELLATION_ORDER } from '../../src/rewards';

const q = new URLSearchParams(location.search);
const inset = Number(q.get('inset') ?? 0);
const clockIs = q.get('clock');
const manual = clockIs === 'manual';
const pixels = q.get('pixels');
const finished = Number(q.get('finished') ?? 0);
const stars = Number(q.get('stars') ?? 0);
const noFlight = q.get('flight') === 'none';
let manualMs = 0;
/** With clock=frames: how far each frame moves the flight's clock on. The flight steps through it by 50 ms at most. */
const FRAME_MS = 400;
let held = true;
/** What a `runTo` is waiting for, asked after each frame drawn. */
let reached: (() => boolean) | null = null;
if (pixels !== null) Object.defineProperty(window, 'devicePixelRatio', { value: Number(pixels) });
const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

if (inset > 0) {
  const style = document.createElement('style');
  style.textContent = `:root { --pad-b: ${inset}px !important; }`;
  document.head.appendChild(style);
}

const status = {
  ready: false,
  webgl: canDraw3d(document),
  flightLoaded: false,
  error: null as string | null,
  /** The most drawn in one frame: draw calls, triangles and points (each its own most). */
  busiest: null as { calls: number; triangles: number; points: number } | null,
  /** The box round the tiger on the view as last drawn, as fractions of the view (flight.ts, tigerOnView). */
  tiger(): { x: number; y: number; w: number; h: number } | null {
    return tigerBox?.() ?? null;
  },
  resetBusiest() {
    status.busiest = null;
  },
  /** With clock=frames: lets the flight's clock go. */
  run() {
    held = false;
  },
  /** With clock=frames: stops the flight's clock where it is; its frames are still drawn. */
  hold() {
    held = true;
  },
  /**
   * With clock=frames: runs until `selector` is on the page (at once when it is not given), then `ms` more of the
   * flight's clock, and holds it there with that moment drawn.
   */
  runTo(ms: number, selector?: string) {
    let end = selector === undefined ? manualMs + ms : null;
    held = false;
    return new Promise<void>((resolve) => {
      reached = () => {
        if (end === null && document.querySelector(selector!)) end = manualMs + ms;
        if (end === null || manualMs < end) return false;
        held = true;
        resolve();
        return true;
      };
    });
  },
  /** With clock=manual: moves the flight's clock on by `ms`, 200 ms a frame (one frame counts at most a second). */
  async advance(ms: number) {
    for (let left = ms; left > 0; left -= 200) {
      manualMs += Math.min(200, left);
      await frame();
    }
    await frame();
    await frame();
  },
};
(window as unknown as { __flight: typeof status }).__flight = status;

const root = document.querySelector<HTMLElement>('#app')!;
const storage = createMemoryStorage();
storage.setItem(ROSTER_KEY, KEEPS_BOTH);
if (finished > 0) storage.setItem('funtimemath:profile:rex', serialize({ ...createChildState('rex', 'K'), sessionsFinished: finished }));
for (const who of stars > 0 ? ['rex', 'sparkle'] : []) {
  const constellations = Array.from({ length: stars }, (_, i) => CONSTELLATION_ORDER[i % CONSTELLATION_ORDER.length]!);
  storage.setItem(`funtimemath:collection:${who}`, JSON.stringify({ version: 2, profileId: who, hatchlings: [], mastery: [], constellations }));
}
let tigerBox: (() => { x: number; y: number; w: number; h: number }) | null = null;
createApp({
  doc: document,
  root,
  storage: () => storage,
  speaker: fakeSpeech(30).speaker,
  now: () => Date.now(),
  rng: Math.random,
  reducedMotion: () => false,
  plan: () => ({
    game: 'flash-frame',
    steps: [questionStep(seeQuestion({ count: 3, flashMs: null })), { type: 'playBreak' }, questionStep(seeQuestion({ count: 1, flashMs: null }))],
  }),
  flight: noFlight
    ? null
    : () =>
    import('../../src/flight/flight').then((m) => {
      const f = m.createFlight(document, {
        now: clockIs === null ? () => performance.now() : manual ? () => manualMs : () => (held ? manualMs : (manualMs += FRAME_MS)),
        drew: (info) => {
          if (reached?.()) reached = null;
          tigerBox = info.tiger;
          const b = status.busiest ?? { calls: 0, triangles: 0, points: 0 };
          status.busiest = { calls: Math.max(b.calls, info.calls), triangles: Math.max(b.triangles, info.triangles), points: Math.max(b.points, info.points) };
        },
      });
      status.flightLoaded = true;
      return f;
    }),
});
status.ready = true;
