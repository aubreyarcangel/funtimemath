/**
 * Test support for shifting a ten's hidden-picture checks (shift-hidden.test.ts, shift-masked.test.ts):
 * a question walked to the moment before a part is answered, and the page drawn then. Not part of the app.
 */
import { buildQuestion, shiftParts, type AnswerKind, type PlanStep, type QuestionSpec, type Stage } from '../../engine';
import { startSession, step, type RunnerEvent, type RunnerState } from '../../session';
import { utteranceText } from '../../voice';
import { partSteps, present, presentSteps } from './present';
import { renderMakeTenMover } from './view';

const T0 = 7_000_000;
export const SKILL = 'g1-shift-a-ten';
export const STAGES = ['counters', 'blank', 'numerals', 'missing'] as const;
const shift = (n: number, stage: Stage): QuestionSpec => buildQuestion({ skill: SKILL, stage, fact: { kind: 'shift-ten', n }, flashMs: 3000 });
function stepOf(question: QuestionSpec, kind: AnswerKind): PlanStep {
  return { type: 'question', question, meta: { kind, hints: kind === 'practice', scored: true, droppedFrom: null } };
}
const moved: RunnerEvent = { type: 'presented', now: T0 + 2 };
function drive(s: RunnerState, taps: number[]): RunnerState {
  let r = s;
  for (const v of taps) {
    while (r.phase.kind === 'present') r = step(r, moved).state;
    r = step(r, { type: 'tap', value: v, now: T0 + 1 }).state;
  }
  while (r.phase.kind === 'present') r = step(r, moved).state;
  return r;
}

/**
 * Lets the current task end. happy-dom keeps each query's result behind a WeakRef, and a WeakRef keeps what it
 * holds alive until the task that made it ends: a test that draws and searches thousands of pages in one task
 * keeps every one of them. The heavy tests await this after each fact, so each fact's pages are let go.
 */
export const nextTask = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
/** The heavy tests' time limit: thousands of pages drawn, seconds alone, more under a loaded full run. */
export const HEAVY_MS = 60_000;

/** The parts of n, in the order asked, from the engine (43: 3, 30, 13; or 40, 3, 30, 13 with the first step's two parts). */
export const parts = (n: number) => shiftParts(n).map((p) => p.value);
/** The index of the first part after the shift. */
export const STEP_TWO = shiftParts(43).findIndex((p) => p.step === 1);

/** The runner while the ten is highlighted before it shifts (the counters stage): every part of the first step given right. */
export function atHold(n: number, kind: AnswerKind): RunnerState {
  let r = startSession({ game: 'make-ten-mover', steps: [stepOf(shift(n, 'counters'), kind)] }, T0, presentSteps, partSteps);
  for (const v of parts(n).slice(0, STEP_TWO)) r = step(r, { type: 'tap', value: v, now: T0 + 1 }).state;
  return r;
}

/** When a page is looked at: before part `before` is answered, in practice or a check, or after an unhelped miss on it. */
export interface When {
  readonly before: number;
  readonly kind: AnswerKind;
  readonly missed: boolean;
}
export const WHENS: readonly When[] = parts(43).flatMap((_, before) => [
  { before, kind: 'practice' as const, missed: false },
  { before, kind: 'check' as const, missed: false },
  { before, kind: 'check' as const, missed: true },
]);

/** The runner at that moment: every part before it given right, then (missed) a wrong answer to it in a check. */
export function at(n: number, stage: Stage, w: When): RunnerState {
  const right = parts(n).slice(0, w.before);
  const p = shiftParts(n)[w.before]!;
  const wrong = p.role === 'tens' ? (p.value === 90 ? 80 : p.value + 10) : p.value + 1;
  const s = startSession({ game: 'make-ten-mover', steps: [stepOf(shift(n, stage), w.kind)] }, T0, presentSteps, partSteps);
  return drive(s, w.missed ? [...right, wrong] : right);
}

export const said = (s: RunnerState) => {
  const p = present(s).prompt;
  return p ? utteranceText(p) : null;
};

/** The page, its pads taken out (they hold every number by design). */
export function page(s: RunnerState): Element {
  const el = renderMakeTenMover(document, present(s), { cheer: (d: Document) => d.createElement('span') });
  el.querySelectorAll('.pad, .pad-slot, .tens-ones-pad').forEach((p) => p.remove());
  return el;
}

/** Drawing coordinates and sizes of an SVG element: the same for every fact (shift-masked.test.ts), so they say nothing. */
const GEOMETRY = new Set(['x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height', 'd', 'points', 'viewBox', 'transform', 'stroke-width', 'font-size', 'stroke-dasharray', 'opacity']);
/** Drawing styles and a bond's own names for its pieces (`data-line="1"`, `part-0`): the same for every fact. */
const STYLE = new Set(['font-weight', 'data-line']);
const fixed = (v: string) => v.replace(/#[0-9a-f]{3,8}\b/gi, '').replace(/\bpart-\d\b/g, '');

/** Every whole number in the page's text and in every attribute (classes, labels, data, styles), but an SVG element's geometry, colours and the bond's names for its pieces. */
export function numbersIn(el: Element): string[] {
  const out: string[] = [];
  for (const e of [el, ...el.querySelectorAll('*')]) {
    for (const n of e.childNodes) if (n.nodeType === 3) out.push(...((n.textContent ?? '').match(/\d+/g) ?? []));
    const svg = e.namespaceURI === 'http://www.w3.org/2000/svg';
    for (const a of e.attributes) if (!(svg && (GEOMETRY.has(a.name) || STYLE.has(a.name)))) out.push(...(fixed(a.value).match(/\d+/g) ?? []));
  }
  return out;
}

/**
 * The page with every number written in its text and its labels masked, and nothing else: every attribute,
 * the drawing's coordinates and styles included, is kept. The same for every fact means nothing but the
 * written numbers differs between facts, so the drawing carries no answer.
 */
export function masked(el: Element): string {
  const copy = el.cloneNode(true) as Element;
  for (const e of [copy, ...copy.querySelectorAll('*')]) {
    for (const n of e.childNodes) if (n.nodeType === 3) n.textContent = (n.textContent ?? '').replace(/\d+/g, '#');
    const label = e.getAttribute('aria-label');
    if (label !== null) e.setAttribute('aria-label', label.replace(/\d+/g, '#'));
  }
  return copy.outerHTML;
}
