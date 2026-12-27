/**
 * The rules of the three acts that are not the flight (docs/app/82-the-tigers-acts.md), as plain logic: no drawing, no
 * timers, no randomness. The drawing (star-tracks.ts, cloud-pounce.ts, moon-dance.ts) steps these by the act's own
 * clock and draws what they say; tests drive them directly.
 *
 * Nothing in an act can be failed or lost, and none shows a number. Left alone, each plays itself to its end, and the
 * session's constellation is always whole then: it was kept before the act began (ADR 0008, ADR 0012).
 */

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** How many of a picture's `stars` have been sent up after `done` of `of` turns: all of them after the last. */
export function shareOf(stars: number, done: number, of: number): number {
  return of <= 0 ? stars : Math.min(stars, Math.ceil((stars * Math.max(0, done)) / of));
}

// ---------------------------------------------------------------- Star tracks

export type Dot = readonly [number, number];

/** One star to go to: along a line from the star before it, or a leap to where the next stroke starts (`from` null). */
export interface TrackStep {
  readonly to: Dot;
  readonly from: Dot | null;
}

/** The way through a picture: every stroke in turn, with a leap to the start of each. */
export function stepsOf(strokes: readonly (readonly Dot[])[]): readonly TrackStep[] {
  return strokes.flatMap((s) => s.map((to, i): TrackStep => ({ to, from: i > 0 ? s[i - 1]! : null })));
}

/** The child leads the way through this many stars of a big picture, the first of them the tiger's own leap in; the tiger gallops through the rest by itself. */
export const TRACK_STEPS = 14;
/** The child's part ends after this long whatever is drawn, and the tiger finishes the picture. */
export const TRACK_LIMIT_S = 40;
/** Left alone this long, the tiger goes on by itself, and after that a step at a time. */
export const TRACK_IDLE_S = 6;
const TRACK_AGAIN_S = 2.4;
/** How long the drawn finger waits before it shows the way. */
export const TRACK_HINT_S = 2.2;

export class Tracks {
  readonly steps: readonly TrackStep[];
  /** The last step asked for, and the last one begun (-1 before the first). */
  asked = 0;
  begun = -1;
  /** Seconds since the child last reached a star. */
  idle = 0;
  /** The tiger is finishing the picture by itself, quickly. */
  finishing = false;
  private t = 0;
  private again = false;

  constructor(strokes: readonly (readonly Dot[])[]) {
    this.steps = stepsOf(strokes);
  }
  /** The star that glows: the next to go to; null when there is none, or the tiger is finishing. */
  get goal(): TrackStep | null {
    return this.finishing ? null : (this.steps[this.asked + 1] ?? null);
  }
  get finished(): boolean {
    return this.begun >= this.steps.length - 1;
  }
  /** The child reached the star that glows. */
  reach(): void {
    if (!this.goal) return;
    this.asked++;
    this.idle = 0;
    this.again = false;
    this.maybeFinish();
  }
  /** Time passes: `touching` while a finger is on the screen, which holds off the tiger going on by itself. */
  step(dt: number, touching: boolean): void {
    this.t += dt;
    this.idle += dt;
    if (this.finishing) return;
    if (!touching && this.goal && this.idle >= (this.again ? TRACK_AGAIN_S : TRACK_IDLE_S)) {
      this.asked++;
      this.idle = 0;
      this.again = true;
    }
    this.maybeFinish();
  }
  /** The next step for the tiger to take, when it is free: null when none is asked for. */
  next(): TrackStep | null {
    if (this.begun >= this.asked) return null;
    return this.steps[++this.begun] ?? null;
  }
  private maybeFinish() {
    if (this.asked + 1 >= TRACK_STEPS || this.t >= TRACK_LIMIT_S) {
      this.finishing = true;
      this.asked = this.steps.length - 1;
    }
  }
}

/** Seconds a step takes: by its length (world units), a leap always the same, and quick when the tiger is finishing. */
export function trackTime(step: TrackStep, length: number, finishing: boolean): number {
  const s = step.from ? Math.min(0.9, Math.max(0.28, length / 13)) : 0.75;
  return finishing ? Math.min(s, 0.3) : s;
}

// ---------------------------------------------------------------- Cloud pounce

/** How long the child pounces: fixed, however many clouds are found. */
export const POUNCE_S = 32;
/** The picture's stars are shared out over this many clouds; clouds after that burst into glitter. */
export const POUNCE_FINDS = 9;
/** Left alone this long, the tiger pounces by itself; the drawn finger shows a cloud before that. */
export const POUNCE_IDLE_S = 7;
export const POUNCE_HINT_S = 2.5;
export const CROUCH_S = 0.42;
const LEAP_S = 0.62;
const HIGH_LEAP_S = 1.15;
const REST_S = 0.3;
/** Taps kept while a pounce is under way. */
const KEPT_TAPS = 2;

/** Where to pounce: a cloud by its index, or a bare point of the floor. */
export type Prey = { readonly cloud: number } | { readonly x: number; readonly z: number };

export interface Pounce {
  readonly prey: Prey;
  /** Every fourth is a high bounce with a somersault. */
  readonly high: boolean;
  t: number;
  landed: boolean;
}

/** The parts of a pounce, each 0 to 1. */
export function pounceParts(p: Pounce): { readonly crouch: number; readonly leap: number; readonly rest: number } {
  const leapS = p.high ? HIGH_LEAP_S : LEAP_S;
  return { crouch: clamp01(p.t / CROUCH_S), leap: clamp01((p.t - CROUCH_S) / leapS), rest: clamp01((p.t - CROUCH_S - leapS) / REST_S) };
}

export type PounceEvent = { readonly kind: 'crouch' | 'leap' | 'land'; readonly pounce: Pounce } | { readonly kind: 'over' };

export class Pounces {
  now: Pounce | null = null;
  /** Clouds found so far: never shown. */
  finds = 0;
  idle = 0;
  over = false;
  private t = 0;
  private count = 0;
  private readonly kept: Prey[] = [];

  /** A tap: pounce there, now or after the pounce under way. */
  ask(prey: Prey): void {
    if (this.over || this.t >= POUNCE_S) return;
    this.idle = 0;
    if (this.kept.length < KEPT_TAPS) this.kept.push(prey);
  }
  step(dt: number): PounceEvent[] {
    const out: PounceEvent[] = [];
    this.t += dt;
    this.idle += dt;
    if (this.now) {
      const p = this.now;
      const before = p.t;
      p.t += dt;
      if (before < CROUCH_S && p.t >= CROUCH_S) out.push({ kind: 'leap', pounce: p });
      const { leap, rest } = pounceParts(p);
      if (leap >= 1 && !p.landed) {
        p.landed = true;
        out.push({ kind: 'land', pounce: p });
      }
      if (rest >= 1) {
        this.now = null;
        this.idle = 0;
      }
    }
    if (this.now || this.over) return out;
    if (this.t >= POUNCE_S) {
      this.over = true;
      out.push({ kind: 'over' });
      return out;
    }
    const prey = this.kept.shift();
    if (prey) {
      this.count++;
      this.now = { prey, high: this.count % 4 === 0, t: 0, landed: false };
      out.push({ kind: 'crouch', pounce: this.now });
    }
    return out;
  }
}

// ---------------------------------------------------------------- Moon dance

/** The five moves, in the order of their stones. */
export const MOVES = ['jump', 'spin', 'wave', 'wiggle', 'flip'] as const;
export type Move = (typeof MOVES)[number];
/** The child makes the dance for this long. */
export const MAKE_S = 20;
/** The last this many moves are danced back. */
export const DANCE_MOVES = 8;
export const MOVE_S = 0.95;
/** Between the child's part and the dance: time for "Now watch your dance!". */
const GAP_S = 1.7;
/** Left alone this long, the tiger dances a move of its own, so there is always a dance. */
export const DANCE_IDLE_S = 6;
export const DANCE_HINT_S = 4;

export type DanceEvent =
  | { readonly kind: 'move'; readonly move: number; readonly back: boolean }
  | { readonly kind: 'landed'; readonly move: number }
  | { readonly kind: 'watch' }
  | { readonly kind: 'over' };

export class Dance {
  mode: 'make' | 'gap' | 'show' | 'over' = 'make';
  /** The move being danced, and how far through it is (0 to 1). */
  move: { readonly i: number; u: number; landed: boolean } | null = null;
  readonly made: number[] = [];
  /** How many of the dance's moves have been danced back, of how many. */
  shown = 0;
  idle = 0;
  private t = 0;
  private modeAt = 0;
  private kept: number | null = null;
  private out: DanceEvent[] = [];

  /** The moves danced back. */
  get dance(): readonly number[] {
    return this.made.slice(-DANCE_MOVES);
  }
  /** A stone is tapped: its move now, or next when one has only just begun. */
  press(i: number): void {
    if (this.mode !== 'make' || this.t >= MAKE_S) return;
    this.idle = 0;
    if (!this.move || this.move.u > 0.55) this.begin(i);
    else this.kept = i;
  }
  step(dt: number): DanceEvent[] {
    this.t += dt;
    this.idle += dt;
    if (this.move) {
      this.move.u += dt / MOVE_S;
      if (this.move.u > 0.93 && !this.move.landed) {
        this.move.landed = true;
        this.out.push({ kind: 'landed', move: this.move.i });
      }
      if (this.move.u >= 1) this.move = null;
    }
    if (this.mode === 'make') {
      if (!this.move && this.kept !== null) this.begin(this.kept);
      if (this.t >= MAKE_S && !this.move) {
        // A dance of one move at least, whatever was tapped.
        if (this.made.length === 0) this.made.push(0);
        this.to('gap');
        this.out.push({ kind: 'watch' });
      } else if (this.idle >= DANCE_IDLE_S && this.t < MAKE_S) this.press(this.made.length % MOVES.length);
    } else if (this.mode === 'gap') {
      if (this.t - this.modeAt >= GAP_S) this.to('show');
    } else if (this.mode === 'show' && !this.move) {
      if (this.shown < this.dance.length) this.begin(this.dance[this.shown++]!);
      else {
        this.to('over');
        this.out.push({ kind: 'over' });
      }
    }
    return this.out.splice(0);
  }
  private to(mode: Dance['mode']) {
    this.mode = mode;
    this.modeAt = this.t;
  }
  private begin(i: number) {
    this.move = { i, u: 0, landed: false };
    this.kept = null;
    const back = this.mode === 'show';
    if (!back) this.made.push(i);
    this.out.push({ kind: 'move', move: i, back });
  }
}
