// @vitest-environment happy-dom
/**
 * Test support for the highlight before a move (issue #48; rules R49, R131): walking a question through every
 * state, and the sweep over every fact of a list of skills that the highlight-sweep test files run (three files, so
 * the three parts run side by side; each draws thousands of pages). Not part of the app.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { buildQuestion, factsForSkill, shiftParts, type AnswerKind, type Fact, type PlanStep, type QuestionSpec, type SkillId, type Stage } from '../../engine';
import { currentPresentStep, startSession, step, type RunnerEvent, type RunnerState } from '../../session';
import { GROUP_MOVE_MS, HIGHLIGHT_HOLD_MS, partSteps, present, presentSteps } from './present';
import { renderMakeTenMover } from './view';

export const T0 = 3_000_000;
export const STAGES: readonly Stage[] = ['counters', 'blank', 'numerals', 'missing'];
/** Every skill whose counters stage moves a group. */
export const MOVING: readonly SkillId[] = ['g1-add-across-10', 'g1-add-across-10-other-way', 'g1-add-across-next-ten', 'g1-subtract-across-10', 'g1-subtract-from-ten', 'g1-subtract-within-100', 'g1-shift-a-ten'];
/** The game's skills where nothing moves. */
export const STILL: readonly SkillId[] = ['g1-add-across-10-five-and-five', 'g1-subtract-missing-part', 'g1-next-ten'];

export const question = (skill: SkillId, fact: Fact, stage: Stage): QuestionSpec => buildQuestion({ skill, stage, fact, flashMs: 3000 });
export function runner(q: QuestionSpec, kind: AnswerKind): RunnerState {
  const helped = kind === 'practice' || kind === 'warmup';
  const s: PlanStep = { type: 'question', question: q, meta: { kind, hints: helped, scored: kind !== 'warmup', droppedFrom: null } };
  return startSession({ game: 'make-ten-mover', steps: [s] }, T0, presentSteps, partSteps);
}
export const render = (s: RunnerState) => renderMakeTenMover(document, present(s), { cheer: (d: Document) => d.createElement('span') });
/** The part asked first after the move: the total when adding; when shifting, the first part after the shift. */
export const afterMove = (q: QuestionSpec) => (q.fact.kind === 'shift-ten' ? shiftParts(q.fact.n).findIndex((p) => p.step === 1) : 1);
export const HOLD = { kind: 'wait', ms: HIGHLIGHT_HOLD_MS, still: true } as const;
export const MOVE = { kind: 'wait', ms: GROUP_MOVE_MS } as const;

/** How each answer part is tried on a walk: right first time, wrong then right, or wrong twice. */
export type Path = 'right' | 'fixed' | 'wrong';
export interface Seen {
  readonly state: RunnerState;
  readonly page: HTMLElement;
}
/** Walks one question to its end, answering every part along `path`, and gives every state it passed through. */
export function walkStates(q: QuestionSpec, kind: AnswerKind, path: Path): RunnerState[] {
  let s = runner(q, kind);
  const seen: RunnerState[] = [];
  const tried = new Map<number, number>();
  for (let n = 0; n < 60 && s.phase.kind !== 'finished'; n++) {
    seen.push(s);
    const ph = s.phase;
    let e: RunnerEvent;
    if (ph.kind === 'present') e = { type: 'presented', now: T0 };
    else if (ph.kind === 'ready') e = { type: 'show' } as RunnerEvent;
    else if (ph.kind === 'answer') {
      const right = q.expected[ph.part]!;
      const t = tried.get(ph.part) ?? 0;
      tried.set(ph.part, t + 1);
      const ok = path === 'right' || (path === 'fixed' && t > 0);
      e = { type: 'tap', value: ok ? right : right === 0 ? 1 : right - 1, now: T0 };
    } else e = { type: 'next', now: T0 };
    s = step(s, e).state;
  }
  return seen;
}
export const walk = (q: QuestionSpec, kind: AnswerKind, path: Path): Seen[] => walkStates(q, kind, path).map((state) => ({ state, page: render(state) }));

export const tiles = (el: Element) => [...el.querySelectorAll('[data-highlight]')];
/** The drawn counters of an element, as "cx,cy,fill", with a group offset applied. */
export function countersOf(el: Element, dx = 0, dy = 0): string[] {
  return [...el.querySelectorAll('circle[data-cell]')].map((c) => `${Math.round(Number(c.getAttribute('cx')) + dx)},${Math.round(Number(c.getAttribute('cy')) + dy)},${c.getAttribute('fill')}`).sort();
}
/** Where a moving drawing starts each of its pieces: its counters with each piece's --dx, --dy applied. */
export function movingStarts(page: Element): string[] {
  const out: string[] = [];
  for (const piece of page.querySelectorAll<SVGGElement>('.moving [style*="--dx"]')) {
    if (piece.classList.contains('shadow')) continue;
    const st = piece.getAttribute('style')!;
    const dx = Number(st.match(/--dx: (-?[\d.]+)px/)![1]);
    const dy = Number(st.match(/--dy: (-?[\d.]+)px/)![1]);
    out.push(...countersOf(piece, dx, dy));
  }
  return out.sort();
}
export const isHold = (s: RunnerState) => s.phase.kind === 'present' && present(s).picture !== null && 'state' in present(s).picture! && (present(s).picture as { state: { kind: string } }).state.kind === 'highlighted';

export const rest = (el: Element) => {
  const c = el.querySelector('svg')!.cloneNode(true) as Element;
  c.querySelector('.held, .moving')?.remove();
  return c.outerHTML;
};

/** The picture state a presentation shows, if any. */
export const pictureKind = (s: RunnerState) => {
  const pic = present(s).picture as { state?: { kind: string } } | null;
  return pic?.state?.kind ?? null;
};

/*
 * The sweep reads drawn markup as text: querying many thousands of drawings is what happy-dom keeps in memory.
 * The renderers write attributes in a fixed order, which these read.
 */
/** The element that opens at `start` in `html`, with all it holds. */
function elementAt(html: string, start: number): string {
  const tag = html.slice(start + 1).match(/^[a-z]+/)![0];
  let depth = 0;
  const re = new RegExp(`<${tag}\\b|</${tag}>`, 'g');
  re.lastIndex = start;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    depth += m[0].startsWith('</') ? -1 : 1;
    if (depth === 0) return html.slice(start, m.index + m[0].length);
  }
  throw new Error('unclosed');
}
/** The group whose class is `cls` (held or moving), or null. */
function groupHtml(html: string, cls: 'held' | 'moving'): string | null {
  const at = html.indexOf(`class="${cls}"`);
  return at === -1 ? null : elementAt(html, html.lastIndexOf('<g', at));
}
const tilesIn = (html: string) => [...html.matchAll(/<rect data-highlight="" x="(-?[\d.]+)" y="(-?[\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)].map((m) => `${Math.round(Number(m[1]) + Number(m[3]) / 2)},${Math.round(Number(m[2]) + Number(m[4]) / 2)}`).sort();
const countersIn = (html: string, dx = 0, dy = 0) => [...html.matchAll(/<circle data-cell="[a-z]+" cx="(-?[\d.]+)" cy="(-?[\d.]+)" r="[\d.]+" fill="(#[0-9a-f]{6})"/g)].map((m) => `${Math.round(Number(m[1]) + dx)},${Math.round(Number(m[2]) + dy)},${m[3]}`).sort();
/** Where a moving group starts each counter: each piece's counters with its --dx, --dy. */
function startsIn(moving: string): string[] {
  const out: string[] = [];
  for (const m of moving.matchAll(/<g (?:class="piece" )?style="--dx: (-?[\d.]+)px; --dy: (-?[\d.]+)px[^"]*"/g)) out.push(...countersIn(elementAt(moving, m.index), Number(m[1]), Number(m[2])));
  return out.sort();
}
/** The picture's drawing without the held or moving group. */
function restOf(html: string): string {
  const svg = elementAt(html, html.indexOf('<svg'));
  const g = groupHtml(svg, 'held') ?? groupHtml(svg, 'moving');
  return g ? svg.replace(g, '') : svg;
}

/**
 * happy-dom keeps each query's result behind a WeakRef, and a WeakRef keeps what it holds alive until the task
 * that made it ends. A sweep run as one task keeps every drawing it ever queried (several renderers query their
 * own drawing): gigabytes. So the sweep lets each fact's task end before the next.
 */
export const nextTask = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/**
 * A state's stage drawn without its pad or celebration card (whether a hold has a pad is read from its
 * presentation): the picture, the equation and the work are what a tile could be in, and the pads are most of
 * the drawing time.
 */
const stageOf = (s: RunnerState) => renderMakeTenMover(document, { ...present(s), pad: null, celebration: null }, { cheer: (d: Document) => d.createElement('span') }).outerHTML;
/** A state's page as drawn, its pad left out (the pads hold no picture), its celebration card kept. */
const pageOf = (s: RunnerState) => renderMakeTenMover(document, { ...present(s), pad: null }, { cheer: (d: Document) => d.createElement('span') }).outerHTML;
/** What a state's page is drawn from, but its words and its pad: two states with the same key draw the same page. */
const pageKey = (s: RunnerState) => JSON.stringify({ ...present(s), prompt: null, pad: null });

/**
 * One sweep over every fact of every moving skill, at every stage, in practice and in a delayed check, on every
 * path (right first time, wrong then right, wrong twice), noting every state that breaks a rule below.
 */
export async function sweep(skills: readonly SkillId[]) {
  const bad = { outsideHold: [] as string[], notCounters: [] as string[], tooEarly: [] as string[], adds: [] as string[], hidden: [] as string[], checkDiffers: [] as string[], tileOff: [] as string[] };
  let holds = 0;
  let pagesDrawn = 0;
  for (const skill of skills)
    for (const fact of factsForSkill(skill))
      for (const stage of STAGES) {
        await nextTask();
        const q = question(skill, fact, stage);
        let practiceHolds = '';
        // Every page of every walk that is not a hold or a move is drawn and searched for a tile or a held or
        // moving group: asked, helped after a wrong first try, a shown answer, a celebration, "Next one." after a
        // check's miss. Pages drawn from the same presentation are the same page, so each is drawn once.
        const seenPages = new Set<string>();
        for (const kind of ['practice', 'check'] as const)
          for (const path of ['right', 'fixed', 'wrong'] as const) {
            // A check is not helped: "fixed" and "wrong" end the same way there.
            if (kind === 'check' && path === 'fixed') continue;
            const states = walkStates(q, kind, path);
            // Every state's presentation is read. Drawn as well: every state of the counters stage answered right first
            // time in practice (the views draw tiles only for a highlighted or moving picture, and every other walk's
            // holds show the same pictures, checked below).
            const drawn = stage === 'counters' && kind === 'practice' && path === 'right';
            const kinds = states.map(pictureKind);
            const pages = states.map((s) => (drawn ? stageOf(s) : ''));
            let answered = false;
            let theseHolds = '';
            states.forEach((state, i) => {
              const where = `${skill} ${q.itemKey} ${stage} ${kind} ${path} ${JSON.stringify(state.phase)}`;
              const shown = kinds[i];
              const hold = state.phase.kind === 'present' && shown === 'highlighted';
              if (state.phase.kind !== 'present') {
                const key = pageKey(state);
                if (!seenPages.has(key)) {
                  seenPages.add(key);
                  pagesDrawn++;
                  const page = pageOf(state);
                  if (page.includes('data-highlight') || page.includes('class="held"') || page.includes('class="moving"')) bad.tileOff.push(where);
                }
              }
              if (shown === 'highlighted' && !hold) bad.outsideHold.push(where);
              if (shown === 'moving' && state.phase.kind !== 'present') bad.outsideHold.push(`${where} (moving)`);
              if (stage !== 'counters' && (shown === 'highlighted' || shown === 'moving')) bad.hidden.push(where);
              if (hold) {
                holds++;
                theseHolds += JSON.stringify(present(state).picture);
                const st = currentPresentStep(state);
                if (stage !== 'counters' || present(state).pad !== null || present(state).prompt !== null || !st || st.kind !== 'wait' || !st.still) bad.notCounters.push(where);
                // Adding and shifting: the group's size, or the ten, follows an answer the child has given.
                if (!skill.startsWith('g1-subtract') && (!answered || state.phase.kind !== 'present' || state.phase.part !== afterMove(q))) bad.tooEarly.push(where);
                // The move follows it.
                if (kinds[i + 1] !== 'moving') bad.tooEarly.push(`${where} (no move after)`);
              }
              if (drawn) {
                const page = pages[i]!;
                const held = groupHtml(page, 'held');
                const moving = groupHtml(page, 'moving');
                // Tiles only in a held group, or carried under a moving one.
                if ((held !== null) !== hold) bad.outsideHold.push(`${where} (drawn)`);
                if ((moving !== null) !== (shown === 'moving')) bad.outsideHold.push(`${where} (drawn moving)`);
                if (tilesIn(page).length !== tilesIn(held ?? '').length + tilesIn(moving ?? '').length) bad.outsideHold.push(`${where} (tiles)`);
                if (hold && held) {
                  // The tiles add nothing to what the move shows.
                  const next = pages[i + 1] ?? '';
                  const nextMoving = groupHtml(next, 'moving') ?? '';
                  const small = held.includes('data-small-ten');
                  const tiles = tilesIn(held);
                  if (small) {
                    if (tiles.length !== 1) bad.adds.push(`${where} (small ten tile)`);
                  } else {
                    if (JSON.stringify(countersIn(held)) !== JSON.stringify(startsIn(nextMoving))) bad.adds.push(`${where} (counters)`);
                    if (JSON.stringify(tiles) !== JSON.stringify(countersIn(held).map((c) => c.split(',').slice(0, 2).join(',')))) bad.adds.push(`${where} (tiles)`);
                  }
                  // Shifting crosses the ten out as it moves, so only there does the rest differ.
                  if (skill !== 'g1-shift-a-ten' && restOf(page) !== restOf(next)) bad.adds.push(`${where} (rest)`);
                  if (tilesIn(nextMoving).length !== tiles.length) bad.adds.push(`${where} (tiles on the move)`);
                }
              }
              // Every part before the move has been asked once the last of them is (parts are asked in order); the hold after it follows its answer.
              if ((state.phase.kind === 'showAnswer' || state.phase.kind === 'answer') && state.phase.part === afterMove(q) - 1) answered = true;
            });
            if (kind === 'practice' && path === 'right') practiceHolds = theseHolds;
            // Every walk that holds shows the very holds practice does: a check looks like practice, and a fix or a
            // shown answer changes nothing about the group.
            else if (theseHolds !== '' && theseHolds !== practiceHolds) bad.checkDiffers.push(`${skill} ${q.itemKey} ${stage} ${kind} ${path}`);
            // A check that misses the first part moves nothing, so highlights nothing.
            if (kind === 'check' && path === 'wrong' && !skill.startsWith('g1-subtract') && kinds.some((k) => k === 'highlighted')) bad.tooEarly.push(`${skill} ${q.itemKey} ${stage} check wrong`);
            if (kind === 'check' && path === 'right' && theseHolds !== practiceHolds) bad.checkDiffers.push(`${skill} ${q.itemKey} ${stage} check`);
          }
      }
  return { bad, holds, pagesDrawn };
}

/** The sweep's tests, for `skills`: every fact, every stage, practice and a delayed check, every path. */
export function describeSweep(skills: readonly SkillId[]): void {
describe(`where the highlight may show, for every fact of ${skills.join(', ')}, at every stage, in practice and in a delayed check (R49, R131)`, () => {
  let bad: Awaited<ReturnType<typeof sweep>>['bad'];
  let holds = 0;
  let pagesDrawn = 0;
  beforeAll(async () => {
    ({ bad, holds, pagesDrawn } = await sweep(skills));
  }, 600_000);

  it('no tile, held group or moving group on any page but a hold or a move: asked, helped after a wrong first try, a shown answer, a celebration, "Next one." after a check’s miss', () => {
    expect(pagesDrawn).toBeGreaterThan(1000);
    expect(bad.tileOff.slice(0, 5)).toEqual([]);
  });

  it('the sweep met many holds', () => {
    expect(holds).toBeGreaterThan(200);
  });

  it('tiles and the held group only on a hold step, tiles otherwise only carried under a moving group: never while a part is asked or helped, on a shown answer, a celebration or a "Next one"', () => {
    expect(bad.outsideHold.slice(0, 5)).toEqual([]);
  });

  it('a hold only at the counters stage, still (kept with reduced motion), with nothing said and no pad', () => {
    expect(bad.notCounters.slice(0, 5)).toEqual([]);
  });

  it('adding and shifting: the hold only between the parts, after the first part is answered (right, fixed, or once the answer is shown), and always followed by the move; a delayed check that misses it shows none', () => {
    expect(bad.tooEarly.slice(0, 5)).toEqual([]);
  });

  it('the tiles add nothing to what the move shows: the rest of the picture as the move starts, a tile under exactly each counter the move starts from (a small ten: one tile), the same tiles carried on the move', () => {
    expect(bad.adds.slice(0, 5)).toEqual([]);
  });

  it('no tile, held group or moving group on a hidden picture, nor in a written question’s kept model place', () => {
    expect(bad.hidden.slice(0, 5)).toEqual([]);
  });

  it('every walk’s holds are practice’s: a delayed check looks like practice, and a fix or a shown answer changes nothing about the group', () => {
    expect(bad.checkDiffers.slice(0, 5)).toEqual([]);
  });
});
}
