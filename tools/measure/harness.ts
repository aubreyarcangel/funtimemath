/**
 * The measuring harness, for tools/measure/measure.js only: the real app, with
 * its real stylesheets, on a fixed one-question plan. Vite serves it from the
 * checkout being measured; it is not part of the build and is never deployed,
 * so no child can reach it. It changes nothing in the app: it uses the seams
 * the app's own tests use (a fixed plan, a memory store, a silent speaker), and
 * stores and sends nothing.
 *
 * URL parameters: world (rex | sparkle), skill, stage, fact (JSON), wrong
 * (all | first | none: which parts get one wrong try first), inset (the bottom
 * safe-area inset in px, forced through --pad-b). A flashed picture shows for
 * FLASH_MS.
 *
 * `window.__measure.next()` walks to the next state of the question and
 * resolves, once the screen has settled, with what was reached; it rejects when
 * no new state comes within STATE_MS, saying what the page shows. Every time here is by the
 * harness's own clock (harness.html), which runs only while a state is being reached.
 */
import '../../src/app/styles.css';
import '../../src/app/grown-up.css';
import { createApp } from '../../src/app/app';
import { fakeSpeech } from '../../src/app/test-support';
import { buildQuestion, createMemoryStorage, getSkill, serialize, tryOutState, type Fact, type ProfileId, type QuestionSpec, type SkillId, type Stage } from '../../src/engine';

export type Reached =
  | { readonly kind: 'flash' }
  | { readonly kind: 'tap'; readonly part: number }
  | { readonly kind: 'answer'; readonly part: number; readonly helped: boolean }
  | { readonly kind: 'celebration' }
  | { readonly kind: 'done' };

export interface MeasureHarness {
  /** Settles once the question is on the page; rejects when it cannot be. */
  started: Promise<void>;
  question: QuestionSpec | null;
  next(): Promise<Reached>;
}

/** No change to the page for this long counts as settled. */
const QUIET_MS = 200;
/** How long the silent speaker takes over each line. */
const LINE_MS = 30;
/** Longest wait for any one state; then the walk fails and says what the page shows. */
const STATE_MS = 20000;
/** How long the picture is flashed: long enough to measure it while it shows. */
const FLASH_MS = 2000;

const q = new URLSearchParams(location.search);
const world = (q.get('world') ?? 'rex') as ProfileId;
const skill = q.get('skill') as SkillId;
const stage = (q.get('stage') ?? 'counters') as Stage;
const fact = JSON.parse(q.get('fact') ?? 'null') as Fact;
const wrong = q.get('wrong') ?? 'all';
const inset = q.get('inset');

if (inset !== null && Number(inset) > 0) {
  const style = document.createElement('style');
  style.textContent = `:root { --pad-b: ${Number(inset)}px !important; }`;
  document.head.appendChild(style);
}

const root = document.querySelector<HTMLElement>('#app')!;
let changes = 0;
let lastChange = performance.now();
new MutationObserver(() => {
  changes++;
  lastChange = performance.now();
}).observe(root, { childList: true, subtree: true, attributes: true, characterData: true });

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const painted = () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));

async function until<T>(what: string, fn: () => T | null | undefined | false, ms = STATE_MS): Promise<T> {
  const end = performance.now() + ms;
  for (;;) {
    const got = fn();
    if (got) return got;
    if (performance.now() > end) throw new Error(`timed out waiting for ${what}`);
    await sleep(20);
  }
}
const settled = async () => {
  await until('the screen to settle', () => performance.now() - lastChange >= QUIET_MS);
  await painted();
};

const inMain = '.screen.session .main';
/** The keys that answer now: enabled pad keys (and Match maker's halves and same key) outside a kept place. */
const answerKeys = () =>
  [...root.querySelectorAll<HTMLButtonElement>(`${inMain} .num-btn`)].filter(
    (b) => !b.disabled && !b.closest('.off') && (b.dataset.value !== undefined || b.dataset.row !== undefined),
  );
const tensOnesPad = () => root.querySelector<HTMLElement>(`${inMain} .tens-ones-pad:not(.off)`);

/** Equal cuts' shape while the child is cutting it: its answer is the lines made, then Check. */
const cutting = () => root.querySelector<HTMLElement>(`${inMain} .ec-board[data-mode="cut"], ${inMain} .ec-board[data-mode="help"]`);
const CUT = { equal: 1, unequal: 2 };

/**
 * Cuts the shape as a finger would: equal parts for CUT.equal, else as many parts with the first too small. A bar or a
 * square is cut down; a circle through its middle, or from its middle for thirds. The drawing is 360 by 226, the
 * shape in its middle.
 */
function cut(board: HTMLElement, value: number): void {
  const svg = board.querySelector('svg')!;
  const parts = Number(board.dataset.parts);
  const box = svg.getBoundingClientRect();
  const undo = root.querySelector<HTMLButtonElement>(`${inMain} [data-tool="undo"]`)!;
  while (!undo.disabled) undo.click();
  const size = [0.76, 0.88, 1][Number(board.dataset.size) - 1]!;
  const circle = board.dataset.whole === 'circle';
  const width = (board.dataset.whole === 'bar' ? 300 : 178) * size;
  const n = circle && parts !== 3 ? parts / 2 : circle ? parts : parts - 1;
  for (let i = 0; i < n; i++) {
    const right = circle ? i / parts : (i + 1) / parts;
    const at = value === CUT.equal ? right : circle ? right * 0.6 : right * 0.5;
    const turn = (at * 360 - 90) * (Math.PI / 180);
    const [x, y] = circle ? [180 + width * 0.45 * Math.cos(turn), 113 + width * 0.45 * Math.sin(turn)] : [180 + (at - 0.5) * width, 113];
    const where = { clientX: box.left + (x / 360) * box.width, clientY: box.top + (y / 226) * box.height, pointerId: 1, bubbles: true };
    svg.dispatchEvent(new PointerEvent('pointerdown', where));
    svg.dispatchEvent(new PointerEvent('pointerup', where));
  }
  root.querySelector<HTMLButtonElement>(`${inMain} .ec-check`)!.click();
}

/** Bridge builder's gap while the child is building: its answer is the planks laid, then Check. */
const bridging = () => root.querySelector<HTMLElement>(`${inMain} .br-board[data-mode="build"], ${inMain} .br-board[data-mode="help"]`);
const BRIDGE = { fits: 1, short: 2 };

/** Lays two planks: a first way, then another, for BRIDGE.fits; else 1 and 1, too short for every gap. */
function layBridge(board: HTMLElement, value: number): void {
  const undo = root.querySelector<HTMLButtonElement>(`${inMain} [data-tool="undo"]`)!;
  while (!undo.disabled) undo.click();
  const gap = Number(board.dataset.gap);
  const first = Math.ceil(gap / 2);
  // 20 has one way with 2 planks, so its second has 3.
  const again = first === 10 ? [10, 9, 1] : [first + 1, gap - first - 1];
  const planks = value !== BRIDGE.fits ? [1, 1] : board.dataset.ways === '0' ? [first, gap - first] : again;
  for (const p of planks) root.querySelector<HTMLButtonElement>(`${inMain} [data-lay="${p}"]`)!.click();
  root.querySelector<HTMLButtonElement>(`${inMain} .br-check`)!.click();
}

function press(value: number): void {
  const board = cutting();
  if (board) return cut(board, value);
  const gap = bridging();
  if (gap) return layBridge(gap, value);
  const pad = tensOnesPad();
  if (pad) {
    const tens = Math.floor(value / 10) * 10;
    // Both taps run synchronously: the second completes the pair and answers.
    pad.querySelector<HTMLElement>(`[data-row="tens"][data-key="${tens}"]`)!.click();
    pad.querySelector<HTMLElement>(`[data-row="ones"][data-key="${value % 10}"]`)!.click();
    return;
  }
  const key = answerKeys().find((b) => Number(b.dataset.value) === value);
  if (!key) throw new Error(`no key answers ${value}`);
  key.click();
}

/** A wrong answer the screen offers: one more, else one fewer, else any other. */
function wrongFor(right: number): number {
  if (cutting()) return CUT.unequal;
  if (bridging()) return BRIDGE.short;
  if (tensOnesPad()) return right % 10 === 9 ? right - 1 : right + 1;
  const offered = answerKeys().map((b) => Number(b.dataset.value));
  const pick = [right + 1, right - 1, ...offered].find((v) => v !== right && offered.includes(v));
  if (pick === undefined) throw new Error(`no wrong answer to ${right} on screen`);
  return pick;
}

const wrongFirst = (part: number) => wrong === 'all' || (wrong === 'first' && part === 0);

let question: QuestionSpec | null = null;

/** What the question screen shows now, for a state that is not reached. */
const showing = () =>
  [
    root.querySelector('.screen.session') ? 'a question screen' : 'no question screen',
    `${answerKeys().length} keys that answer`,
    root.querySelector(`${inMain} [data-present]`) ? 'a picture to tap' : 'nothing to tap',
  ].join(', ');

async function* walk(): AsyncGenerator<Reached> {
  const q = question!;
  let part = 0;
  let helped = false;
  let flashed = false;
  let tapShown = -1;
  // Each state must be reached within STATE_MS of the one before (counted while the walk runs, not while it is measured).
  let last = 'the start';
  let since = performance.now();
  const reached = (r: Reached) => {
    last = r.kind === 'answer' ? `part ${r.part + 1}${r.helped ? ', helped' : ''}` : r.kind;
    return r;
  };
  for (;;) {
    if (performance.now() - since > STATE_MS) throw new Error(`no new state within ${STATE_MS / 1000} s after ${last}; the page shows ${showing()}`);
    await settled();
    if (root.querySelector(`${inMain} .celebrate`)) {
      yield reached({ kind: 'celebration' });
      return;
    }
    if (answerKeys().length > 0 || cutting() || bridging()) {
      yield reached({ kind: 'answer', part, helped });
      since = performance.now();
      const right = q.expected[part]!;
      const value = !helped && wrongFirst(part) ? wrongFor(right) : right;
      // Check, the name keys and a second Check share one place, and a second tap there within 400 ms is taken as a
      // repeat (src/app/pad-guard.ts): a child has moved a line by then, so the walk waits too.
      if (root.querySelector(`${inMain} .ec-pad, ${inMain} .br-pad`)) await sleep(450);
      const before = changes;
      press(value);
      await until(`the answer ${value} to land`, () => changes > before);
      if (value === right) {
        part++;
        helped = false;
      } else helped = true;
      continue;
    }
    const tap = root.querySelector<HTMLElement>(`${inMain} [data-present]`);
    if (tap) {
      if (tapShown !== part) {
        tapShown = part;
        yield reached({ kind: 'tap', part });
        since = performance.now();
      }
      tap.click(); // does nothing until the step's line has been said
      await sleep(100);
      continue;
    }
    if (q.flashMs !== null && part === 0 && !flashed && root.querySelector(`${inMain} [data-counters][visibility="visible"]`)) {
      flashed = true;
      yield reached({ kind: 'flash' });
      since = performance.now();
      continue;
    }
    await sleep(40);
  }
}

/** The harness's own clock, set in harness.html before anything else loads. */
const clock = (window as unknown as { __clock: { run<T>(p: Promise<T>): Promise<T> } }).__clock;

let steps: AsyncGenerator<Reached> | null = null;
const harness: MeasureHarness = {
  started: Promise.resolve(),
  question: null,
  async next() {
    steps ??= walk();
    const r = await clock.run(steps.next());
    return r.done ? { kind: 'done' } : r.value;
  },
};
(window as unknown as { __measure: MeasureHarness }).__measure = harness;

/**
 * The phone layouts' stylesheet, after the app's own as src/main.ts loads it, when this checkout has one. It
 * is loaded through a glob so the harness (copied into a --base tree) still starts on a ref without it.
 */
const PHONE_CSS = import.meta.glob('../../src/app/phone.css');

async function start() {
  const now = Date.now();
  const storage = createMemoryStorage();
  storage.setItem(`funtimemath:profile:${world}`, serialize(tryOutState(world, skill, stage, now)));
  question = buildQuestion({ skill, stage, fact, flashMs: FLASH_MS });
  harness.question = question;
  const game = getSkill(skill).game;
  const asked = question;
  createApp({
    doc: document,
    root,
    storage: () => storage,
    speaker: fakeSpeech(LINE_MS).speaker,
    now: () => Date.now(),
    rng: Math.random,
    reducedMotion: () => matchMedia('(prefers-reduced-motion: reduce)').matches,
    plan: () => ({ game, steps: [{ type: 'question', question: asked, meta: { kind: 'practice', hints: true, scored: true, droppedFrom: null } }] }),
    // No flight (Interpretation 64): the questions are measured as on main, and the flight has its own check (tools/flight).
    // A ref older than the flight ignores this.
    flight: null,
  });
  (await until('the picker', () => root.querySelector<HTMLElement>(`.card.${world}`))).click();
  (await until('the hub', () => root.querySelector<HTMLElement>(`.tile[data-game="${game}"]`))).click();
  await until('the question', () => root.querySelector('.screen.session'));
}

// The stylesheet comes over the network, which the clock knows nothing of: it is waited for before the clock runs.
harness.started = Promise.all(Object.values(PHONE_CSS).map((load) => load())).then(() => clock.run(start()));
harness.started.catch(() => undefined); // reported by whoever awaits it
