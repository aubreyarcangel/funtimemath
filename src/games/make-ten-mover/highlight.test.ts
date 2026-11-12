// @vitest-environment happy-dom
// Rule book (docs/teaching/rules.md), held in this file: R49, R131: before a group moves, it is highlighted,
// then moved as one group (issue #48; owner decision, 2026-11-12: gold tiles under the group, the group
// raised a little, held 500 ms, then the move). The highlight shows only where the group's size is no
// longer asked, marks only what the move itself shows, and is never on a hidden picture.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import { buildQuestion, factsForSkill, shiftParts, type AnswerKind, type Fact, type PlanStep, type QuestionSpec, type SkillId, type Stage } from '../../engine';
import { HIGHLIGHT_EDGE, HIGHLIGHT_FILL, ONES_COLOUR, TENS_COLOUR } from '../../pictures/render';
import { currentPresentStep, startSession, step, type RunnerEvent, type RunnerState } from '../../session';
import { GROUP_MOVE_MS, HIGHLIGHT_HOLD_MS, partSteps, present, presentSteps } from './present';
import { renderMakeTenMover } from './view';

const T0 = 3_000_000;
const STAGES: readonly Stage[] = ['counters', 'blank', 'numerals', 'missing'];
/** Every skill whose counters stage moves a group. */
const MOVING: readonly SkillId[] = ['g1-add-across-10', 'g1-add-across-10-other-way', 'g1-add-across-next-ten', 'g1-subtract-across-10', 'g1-subtract-from-ten', 'g1-subtract-within-100', 'g1-shift-a-ten'];
/** The game's skills where nothing moves. */
const STILL: readonly SkillId[] = ['g1-add-across-10-five-and-five', 'g1-subtract-missing-part', 'g1-next-ten'];

const question = (skill: SkillId, fact: Fact, stage: Stage): QuestionSpec => buildQuestion({ skill, stage, fact, flashMs: 3000 });
function runner(q: QuestionSpec, kind: AnswerKind): RunnerState {
  const helped = kind === 'practice' || kind === 'warmup';
  const s: PlanStep = { type: 'question', question: q, meta: { kind, hints: helped, scored: kind !== 'warmup', droppedFrom: null } };
  return startSession({ game: 'make-ten-mover', steps: [s] }, T0, presentSteps, partSteps);
}
const render = (s: RunnerState) => renderMakeTenMover(document, present(s), { cheer: (d: Document) => d.createElement('span') });
/** The part asked first after the move: the total when adding; when shifting, the first part after the shift. */
const afterMove = (q: QuestionSpec) => (q.fact.kind === 'shift-ten' ? shiftParts(q.fact.n).findIndex((p) => p.step === 1) : 1);
const HOLD = { kind: 'wait', ms: HIGHLIGHT_HOLD_MS, still: true } as const;
const MOVE = { kind: 'wait', ms: GROUP_MOVE_MS } as const;

/** How each answer part is tried on a walk: right first time, wrong then right, or wrong twice. */
type Path = 'right' | 'fixed' | 'wrong';
interface Seen {
  readonly state: RunnerState;
  readonly page: HTMLElement;
}
/** Walks one question to its end, answering every part along `path`, and gives every state it passed through. */
function walkStates(q: QuestionSpec, kind: AnswerKind, path: Path): RunnerState[] {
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
const walk = (q: QuestionSpec, kind: AnswerKind, path: Path): Seen[] => walkStates(q, kind, path).map((state) => ({ state, page: render(state) }));

const tiles = (el: Element) => [...el.querySelectorAll('[data-highlight]')];
/** The drawn counters of an element, as "cx,cy,fill", with a group offset applied. */
function countersOf(el: Element, dx = 0, dy = 0): string[] {
  return [...el.querySelectorAll('circle[data-cell]')].map((c) => `${Math.round(Number(c.getAttribute('cx')) + dx)},${Math.round(Number(c.getAttribute('cy')) + dy)},${c.getAttribute('fill')}`).sort();
}
/** Where a moving drawing starts each of its pieces: its counters with each piece's --dx, --dy applied. */
function movingStarts(page: Element): string[] {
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
const isHold = (s: RunnerState) => s.phase.kind === 'present' && present(s).picture !== null && 'state' in present(s).picture! && (present(s).picture as { state: { kind: string } }).state.kind === 'highlighted';

describe('every group move is highlighted, held still, then moved (R49, R131)', () => {
  it('one hold, 500 ms, then the 600 ms move: the only place the hold is set', () => {
    expect(HIGHLIGHT_HOLD_MS).toBe(500);
    expect(GROUP_MOVE_MS).toBe(600);
    const src = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'present.ts'), 'utf8');
    expect(src.match(/\b500\b/g)).toHaveLength(1);
  });

  it('adding by making ten (both ways, and across the next ten) and the shifted ten: the hold and the move between the parts, at the counters stage only', () => {
    const cases: [SkillId, Fact][] = [
      ['g1-add-across-10', { kind: 'add', a: 8, b: 6 }],
      ['g1-add-across-10-other-way', factsForSkill('g1-add-across-10-other-way')[0]!],
      ['g1-add-across-next-ten', factsForSkill('g1-add-across-next-ten')[0]!],
      ['g1-shift-a-ten', { kind: 'shift-ten', n: 47 }],
    ];
    for (const [skill, fact] of cases) {
      const q = question(skill, fact, 'counters');
      for (let part = 1; part < q.expected.length; part++) expect(partSteps(q, part), `${skill} ${part}`).toEqual(part === afterMove(q) ? [HOLD, MOVE] : []);
      for (const stage of STAGES.slice(1)) for (let part = 1; part < 4; part++) expect(partSteps(question(skill, fact, stage), part), `${skill} ${stage}`).toEqual([]);
      for (const stage of STAGES) expect(presentSteps(question(skill, fact, stage)), `${skill} ${stage}`).toEqual([]);
    }
  });

  it('taking away: after the tap, a hold before each group’s move (take to ten two, take from ten one, within 100 three); the missing part moves nothing, so nothing is highlighted', () => {
    const sub = (method: 'take-to-ten' | 'take-from-ten' | 'missing-part', skill: SkillId) => question(skill, { kind: 'subtract', total: 14, take: 6, method }, 'counters');
    expect(presentSteps(sub('take-to-ten', 'g1-subtract-across-10'))).toEqual([{ kind: 'tap' }, HOLD, MOVE, HOLD, MOVE]);
    expect(presentSteps(sub('take-from-ten', 'g1-subtract-from-ten'))).toEqual([{ kind: 'tap' }, HOLD, MOVE]);
    expect(presentSteps(sub('missing-part', 'g1-subtract-missing-part'))).toEqual([{ kind: 'tap' }]);
    expect(presentSteps(question('g1-subtract-within-100', { kind: 'subtract-across', a: 25, b: 6 }, 'counters'))).toEqual([{ kind: 'tap' }, HOLD, MOVE, HOLD, MOVE, HOLD, MOVE]);
  });

  it('five and five, the next ten and the missing part move nothing: no hold and never a tile, at any stage', () => {
    for (const skill of STILL)
      for (const fact of factsForSkill(skill).slice(0, 12))
        for (const stage of STAGES)
          for (const path of ['right', 'wrong'] as const) for (const { page } of walk(question(skill, fact, stage), 'practice', path)) expect(tiles(page), `${skill} ${stage}`).toEqual([]);
  }, 60_000);
});

describe('the highlight is gold square tiles under the group, far from the tens and ones colours, never a counter (R49, R131)', () => {
  it('the hub’s "look here" gold: the stylesheet’s --look-here is the tiles’ colour', () => {
    const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../../app/styles.css'), 'utf8');
    expect(css).toMatch(new RegExp(`--look-here:\\s*${HIGHLIGHT_FILL};`));
    expect(css).toMatch(/\.tile\.highlighted \{[^}]*var\(--look-here\)/);
  });

  it('the gold and its edge are far (over 70 in RGB) from the tens and ones colours', () => {
    const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const far = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]!));
    for (const c of [HIGHLIGHT_FILL, HIGHLIGHT_EDGE]) for (const k of [TENS_COLOUR, ONES_COLOUR]) expect(far(c, k), `${c} ${k}`).toBeGreaterThan(70);
  });

  it('8 + 6: after "2", the 2 stand on two gold squares where they are, raised; then they travel on them; then the total is asked with no tile', () => {
    const seen = walk(question('g1-add-across-10', { kind: 'add', a: 8, b: 6 }, 'counters'), 'practice', 'right');
    const held = seen.find((x) => isHold(x.state))!;
    const ts = tiles(held.page);
    expect(ts).toHaveLength(2);
    for (const t of ts) {
      expect(t.tagName.toLowerCase()).toBe('rect');
      expect(t.getAttribute('fill')).toBe(HIGHLIGHT_FILL);
      expect(Number(t.getAttribute('width'))).toBe(Number(t.getAttribute('height')));
    }
    expect(held.page.querySelector('.held')).not.toBeNull();
    expect(held.page.querySelector('.moving')).toBeNull();
    expect(present(held.state).prompt).toBeNull();
    expect(present(held.state).pad).toBeNull();
    const moving = seen[seen.indexOf(held) + 1]!;
    expect(moving.page.querySelectorAll('.moving [data-highlight]')).toHaveLength(2);
    const asked = seen[seen.indexOf(held) + 2]!;
    expect(asked.state.phase).toMatchObject({ kind: 'answer', part: 1 });
    expect(tiles(asked.page)).toEqual([]);
  });

  it('47: the small ten stands on one gold tile before it shifts, nothing crossed out yet; the crossing-out comes with the move', () => {
    const seen = walk(question('g1-shift-a-ten', { kind: 'shift-ten', n: 47 }, 'counters'), 'practice', 'right');
    const held = seen.find((x) => isHold(x.state))!;
    expect(tiles(held.page)).toHaveLength(1);
    expect(held.page.querySelector('.held [data-small-ten]')).not.toBeNull();
    expect(held.page.querySelector('[data-cross]')).toBeNull();
    const moving = seen[seen.indexOf(held) + 1]!;
    expect(moving.page.querySelector('[data-cross]')).not.toBeNull();
    expect(moving.page.querySelectorAll('.moving [data-highlight]')).toHaveLength(1);
  });

  it('25 − 6: the 5, then the small ten that comes down (one tile under it in the row), then the 1 from under the cover', () => {
    const seen = walk(question('g1-subtract-within-100', { kind: 'subtract-across', a: 25, b: 6 }, 'counters'), 'practice', 'right');
    const held = seen.filter((x) => isHold(x.state));
    expect(held.map((x) => tiles(x.page).length)).toEqual([5, 1, 1]);
    expect(held[1]!.page.querySelector('.held [data-small-ten]')).not.toBeNull();
  });
});

const rest = (el: Element) => {
  const c = el.querySelector('svg')!.cloneNode(true) as Element;
  c.querySelector('.held, .moving')?.remove();
  return c.outerHTML;
};

/** The picture state a presentation shows, if any. */
const pictureKind = (s: RunnerState) => {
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
const nextTask = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/**
 * A state's stage drawn without its pad or celebration card (whether a hold has a pad is read from its
 * presentation): the picture, the equation and the work are what a tile could be in, and the pads are most of
 * the drawing time.
 */
const stageOf = (s: RunnerState) => renderMakeTenMover(document, { ...present(s), pad: null, celebration: null }, { cheer: (d: Document) => d.createElement('span') }).outerHTML;

/**
 * One sweep over every fact of every moving skill, at every stage, in practice and in a delayed check, on every
 * path (right first time, wrong then right, wrong twice), noting every state that breaks a rule below.
 */
async function sweep() {
  const bad = { outsideHold: [] as string[], notCounters: [] as string[], tooEarly: [] as string[], adds: [] as string[], hidden: [] as string[], checkDiffers: [] as string[] };
  let holds = 0;
  for (const skill of MOVING)
    for (const fact of factsForSkill(skill))
      for (const stage of STAGES) {
        await nextTask();
        const q = question(skill, fact, stage);
        let practiceHolds = '';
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
  return { bad, holds };
}

describe('where the highlight may show, for every fact of every moving skill, at every stage, in practice and in a delayed check (R49, R131)', () => {
  let bad: Awaited<ReturnType<typeof sweep>>['bad'];
  let holds = 0;
  beforeAll(async () => {
    ({ bad, holds } = await sweep());
  }, 600_000);

  it('the sweep met many holds', () => {
    expect(holds).toBeGreaterThan(1000);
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
