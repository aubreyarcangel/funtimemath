/**
 * The measuring harness, for tools/measure/measure.js only: the real app, with
 * its real stylesheets, on a fixed one-question plan. Vite serves it from the
 * checkout being measured; it is not part of the build and is never deployed,
 * so no child can reach it. It changes nothing in the app: it uses the seams
 * the app's own tests use (a fixed plan, a memory store, a silent speaker), and
 * stores and sends nothing.
 *
 * URL parameters: world (rex | sparkle), skill, stage, fact (JSON), wrong
 * (all | first | none: which parts get one wrong try first), flash (ms), inset
 * (the bottom safe-area inset in px, forced through --pad-b).
 *
 * `window.__measure.next()` walks to the next state of the question and
 * resolves, once the screen has settled, with what was reached.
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
  ready: boolean;
  error: string | null;
  question: QuestionSpec | null;
  next(): Promise<Reached>;
}

/** No change to the page for this long counts as settled. */
const QUIET_MS = 200;
/** How long the silent speaker takes over each line. */
const LINE_MS = 30;
/** Longest wait for any one state. */
const STATE_MS = 30000;

const q = new URLSearchParams(location.search);
const world = (q.get('world') ?? 'rex') as ProfileId;
const skill = q.get('skill') as SkillId;
const stage = (q.get('stage') ?? 'counters') as Stage;
const fact = JSON.parse(q.get('fact') ?? 'null') as Fact;
const wrong = q.get('wrong') ?? 'all';
const flashMs = Number(q.get('flash') ?? 2000);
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

function press(value: number): void {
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
  if (tensOnesPad()) return right % 10 === 9 ? right - 1 : right + 1;
  const offered = answerKeys().map((b) => Number(b.dataset.value));
  const pick = [right + 1, right - 1, ...offered].find((v) => v !== right && offered.includes(v));
  if (pick === undefined) throw new Error(`no wrong answer to ${right} on screen`);
  return pick;
}

const wrongFirst = (part: number) => wrong === 'all' || (wrong === 'first' && part === 0);

let question: QuestionSpec | null = null;

async function* walk(): AsyncGenerator<Reached> {
  const q = question!;
  let part = 0;
  let helped = false;
  let flashed = false;
  let tapShown = -1;
  for (;;) {
    await settled();
    if (root.querySelector(`${inMain} .celebrate`)) {
      yield { kind: 'celebration' };
      return;
    }
    if (answerKeys().length > 0) {
      yield { kind: 'answer', part, helped };
      const right = q.expected[part]!;
      const value = !helped && wrongFirst(part) ? wrongFor(right) : right;
      const since = changes;
      press(value);
      await until(`the answer ${value} to land`, () => changes > since);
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
        yield { kind: 'tap', part };
      }
      tap.click(); // does nothing until the step's line has been said
      await sleep(100);
      continue;
    }
    if (q.flashMs !== null && part === 0 && !flashed && root.querySelector(`${inMain} [data-counters][visibility="visible"]`)) {
      flashed = true;
      yield { kind: 'flash' };
      continue;
    }
    await sleep(40);
  }
}

let steps: AsyncGenerator<Reached> | null = null;
const harness: MeasureHarness = {
  ready: false,
  error: null,
  question: null,
  async next() {
    steps ??= walk();
    const r = await steps.next();
    return r.done ? { kind: 'done' } : r.value;
  },
};
(window as unknown as { __measure: MeasureHarness }).__measure = harness;

async function start() {
  const now = Date.now();
  const storage = createMemoryStorage();
  storage.setItem(`funtimemath:profile:${world}`, serialize(tryOutState(world, skill, stage, now)));
  question = buildQuestion({ skill, stage, fact, flashMs });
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
  });
  (await until('the picker', () => root.querySelector<HTMLElement>(`.card.${world}`))).click();
  (await until('the hub', () => root.querySelector<HTMLElement>(`.tile[data-game="${game}"]`))).click();
  await until('the question', () => root.querySelector('.screen.session'));
  harness.ready = true;
}

start().catch((e: unknown) => {
  harness.error = String(e);
});
