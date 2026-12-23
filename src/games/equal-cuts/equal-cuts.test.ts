// @vitest-environment happy-dom
/** Equal cuts (docs/teaching/equal-cuts.md): what it shows and says, and the child's cutting. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CUT_RESULT, SKILLS, buildQuestion, factsForSkill, type Fact, type SkillId } from '../../engine';
import { CUT_BOX, wholeFrame } from '../../pictures';
import { begin, walk } from '../../test-support';
import { utteranceText } from '../../voice';
import type { GameControl } from '../registry';
import { attachCutting, type Cutting } from './cutting';
import { equalCuts, present } from './index';

type CutFact = Extract<Fact, { kind: 'cut' }>;
const SKILL = { bar: 'k-cut-bars', square: 'k-cut-squares', circle: 'g1-cut-circles' } as const satisfies Record<CutFact['shape'], SkillId>;
const q = (shape: CutFact['shape'], parts: CutFact['parts'], size: CutFact['size'] = 3) => buildQuestion({ skill: SKILL[shape], stage: 'counters', fact: { kind: 'cut', shape, parts, size }, flashMs: 1000 });
const states = (question: ReturnType<typeof q>, answers: number[]) => walk(begin(question, { game: 'equal-cuts' }), answers);
const at = (question: ReturnType<typeof q>, answers: number[]) => states(question, answers).at(-1)!;
const said = (question: ReturnType<typeof q>, answers: number[]) => utteranceText(equalCuts.prompt(at(question, answers))!);
const decor = { cheer: (d: Document) => d.createElement('i') };
const { equal, unequal } = CUT_RESULT;

describe('what is said', () => {
  it('asks for the cut, then for the name of a part, and says both at the end', () => {
    expect(said(q('bar', 3), [])).toBe('Can you cut the fruit bar into 3 equal parts?');
    expect(said(q('square', 4), [equal])).toBe('Is each part 1 half or 1 third or 1 fourth?');
    expect(said(q('circle', 2), [equal, 2])).toBe('2 equal parts. Each part is 1 half.');
  });
  it('helps after a miss, then shows the answer', () => {
    expect(said(q('circle', 3), [unequal])).toBe("Let's look together. Equal parts are all the same size. Can you cut the pizza into 3 equal parts?");
    expect(said(q('circle', 3), [unequal, unequal])).toBe('3 equal parts.');
    expect(said(q('bar', 4), [equal, 3])).toBe("Let's look together. Count the equal parts. 4 equal parts. Is each part 1 half or 1 third or 1 fourth?");
    expect(said(q('bar', 4), [equal, 3, 3])).toBe('Each part is 1 fourth.');
  });
});

describe('the screen', () => {
  it('has the same three name keys in the same order whatever the answer', () => {
    for (const parts of [2, 3, 4] as const) {
      const el = equalCuts.render(document, at(q('bar', parts), [equal]), decor);
      expect([...el.querySelectorAll<HTMLElement>('.num-btn')].map((b) => [b.dataset.value, b.textContent])).toEqual([['2', '1 half'], ['3', '1 third'], ['4', '1 fourth']]);
    }
  });
  it('gives nothing away before a miss: no guide dots, no colours, no numbers in the parts', () => {
    const el = equalCuts.render(document, at(q('square', 4), []), decor);
    expect(el.querySelectorAll('[data-guide], .cut-count')).toHaveLength(0);
    expect(el.querySelector<HTMLButtonElement>('.ec-check')!.disabled).toBe(true);
  });
  it('an unhelped miss reveals nothing: it stays as the child left it', () => {
    const p = present({ ...at(q('bar', 2), []), phase: { kind: 'moveOn' } } as never);
    expect(p.mode).toBe('still');
    expect(p.ask).not.toContainEqual({ kind: 'word', text: 'half' });
  });
  it('every skill of the game is presented at every size', () => {
    for (const s of SKILLS.filter((x) => x.game === 'equal-cuts')) for (const fact of factsForSkill(s.id)) expect(equalCuts.canPresent(buildQuestion({ skill: s.id, stage: 'counters', fact, flashMs: 1000 }))).toBe(true);
  });
});

describe('cutting', () => {
  let root: HTMLElement;
  let control: GameControl | null;
  const FACT = q('bar', 2).fact as CutFact;
  beforeEach(() => {
    // One drawing unit is one pixel.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: CUT_BOX.width, height: CUT_BOX.height, right: CUT_BOX.width, bottom: CUT_BOX.height, x: 0, y: 0 } as DOMRect);
    return () => vi.restoreAllMocks();
  });
  const show = (question: ReturnType<typeof q>, answers: number[] = [], kept?: unknown) => {
    root = document.createElement('div');
    root.append(equalCuts.render(document, at(question, answers), decor));
    control = attachCutting(root, kept);
  };
  const point = (type: string, x: number, y: number, pointerId = 1) => root.querySelector('svg.cuts')!.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId, bubbles: true, cancelable: true }));
  const tap = (x: number, y: number) => (point('pointerdown', x, y), point('pointerup', x, y));
  /** A point on a bar or a square, by its shares across and down. */
  const on = (shape: CutFact['shape'], sx: number, sy = 0.5): [number, number] => {
    const f = wholeFrame({ whole: shape, parts: 2, size: 3 });
    return [f.x + sx * f.w, f.y + sy * f.h];
  };
  const made = () => (control!.kept() as Cutting).cuts;
  const check = () => root.querySelector<HTMLButtonElement>('.ec-check')!;
  const tool = (name: string) => root.querySelector<HTMLButtonElement>(`[data-tool="${name}"]`)!;

  it('a tap cuts; Check then answers with what the cuts make', () => {
    expect(FACT.parts).toBe(2);
    show(q('bar', 2));
    expect(check().disabled).toBe(true);
    tap(...on('bar', 0.25));
    expect([check().disabled, check().dataset.value]).toEqual([false, String(unequal)]);
    tool('undo').click();
    expect([made().length, check().disabled, check().dataset.value]).toEqual([0, true, undefined]);
    tap(...on('bar', 0.52));
    expect(check().dataset.value).toBe(String(equal));
    tap(...on('bar', 0.8));
    expect(check().dataset.value).toBe(String(CUT_RESULT.otherCount));
  });
  it('a press near a line moves it, and a second finger does nothing', () => {
    show(q('bar', 2));
    tap(...on('bar', 0.25));
    point('pointerdown', ...on('bar', 0.27));
    point('pointerdown', ...on('bar', 0.8), 2);
    point('pointermove', ...on('bar', 0.9), 2);
    point('pointermove', ...on('bar', 0.5));
    point('pointerup', ...on('bar', 0.5));
    point('pointermove', ...on('bar', 0.9));
    expect(made()).toHaveLength(1);
    expect(made()[0]!.at).toBeCloseTo(0.5);
  });
  it('a press off the shape does nothing', () => {
    show(q('square', 2));
    tap(4, 4);
    expect(made()).toEqual([]);
  });
  it('Turn makes the next cut of a square go across; a bar and a circle have no Turn', () => {
    show(q('square', 4));
    tap(...on('square', 0.5));
    tool('turn').click();
    tap(...on('square', 0.25, 0.5));
    expect(made().map((c) => c.on)).toEqual(['x', 'y']);
    expect(check().dataset.value).toBe(String(equal));
    for (const shape of ['bar', 'circle'] as const) {
      show(q(shape, 4));
      expect(tool('turn')).toBeNull();
    }
  });
  it('keeps the child’s lines when the question is drawn again, and helps on them until one moves', () => {
    show(q('bar', 2));
    tap(...on('bar', 0.25));
    const kept = control!.kept();
    show(q('bar', 2), [unequal], kept);
    const coloured = () => new Set([...root.querySelectorAll('[data-part] > path:first-child')].map((p) => p.getAttribute('fill'))).size;
    expect(made()).toHaveLength(1);
    expect(root.querySelectorAll('[data-guide]').length).toBeGreaterThan(0);
    expect(coloured()).toBe(2);
    point('pointerdown', ...on('bar', 0.25));
    point('pointermove', ...on('bar', 0.47));
    expect(coloured()).toBe(1);
    // Near a guide dot, it lands on it.
    expect(made()[0]!.at).toBeCloseTo(0.5);
  });
  it('numbers the parts after a miss with another number of parts', () => {
    show(q('bar', 2));
    tap(...on('bar', 0.33));
    tap(...on('bar', 0.66));
    show(q('bar', 2), [CUT_RESULT.otherCount], control!.kept());
    expect([...root.querySelectorAll('.cut-count')].map((t) => t.textContent)).toEqual(['1', '2', '3']);
  });
  it('the naming stands on the child’s own cuts, made exactly equal; on the game’s after two misses', () => {
    show(q('square', 2));
    tool('turn').click();
    tap(...on('square', 0.5, 0.52));
    const outlines = () => [...root.querySelectorAll('[data-part] > path:first-child')].map((p) => p.getAttribute('d'));
    show(q('square', 2), [equal], control!.kept());
    const across = outlines();
    show(q('square', 2), [equal], undefined);
    expect(across).toHaveLength(2);
    expect(outlines()).not.toEqual(across);
    show(q('square', 2), [unequal, unequal], { cuts: [{ on: 'y', at: 0.1 }], across: true } satisfies Cutting);
    expect(outlines()).toHaveLength(2);
  });
  it('a line dragged onto another becomes one with it when let go, so the answer is what is seen', () => {
    show(q('bar', 2));
    tap(...on('bar', 0.5));
    point('pointerdown', ...on('bar', 0.8));
    point('pointermove', ...on('bar', 0.51));
    point('pointerup', ...on('bar', 0.51));
    expect(made()).toHaveLength(1);
    expect(root.querySelectorAll('[data-cut]')).toHaveLength(1);
    expect(check().dataset.value).toBe(String(equal));
    // What is kept while the finger is still down, and what Check says: the same.
    point('pointerdown', ...on('bar', 0.8));
    point('pointermove', ...on('bar', 0.51));
    expect(made()).toHaveLength(1);
    expect(check().dataset.value).toBe(String(equal));
  });
  it('Undo with a line held on top of another takes that line, not the last one made', () => {
    show(q('bar', 4));
    for (const at of [0.3, 0.5, 0.8]) tap(...on('bar', at));
    point('pointerdown', ...on('bar', 0.3));
    point('pointermove', ...on('bar', 0.51));
    tool('undo').click();
    point('pointerup', ...on('bar', 0.51));
    expect(made().map((c) => Number(c.at.toFixed(2)))).toEqual([0.5, 0.8]);
  });
  it('after a miss, a tap by a line is not pulled onto a dot that line already covers', () => {
    show(q('bar', 4), [unequal], { cuts: [{ on: 'x', at: 0.28 }], across: false } satisfies Cutting);
    tap(...on('bar', 0.208));
    expect(made()).toHaveLength(2);
    expect(made()[1]!.at).toBeCloseTo(0.208);
  });
  it('the marks of a miss do not come back on lines that were moved since', () => {
    show(q('bar', 2));
    tap(...on('bar', 0.25));
    show(q('bar', 2), [unequal], control!.kept());
    const marked = () => root.querySelectorAll('[data-part] > path[fill="#4fb86a"], .cut-count').length;
    expect(marked()).toBeGreaterThan(0);
    show(q('bar', 2), [unequal], control!.kept());
    expect(marked()).toBeGreaterThan(0);
    point('pointerdown', ...on('bar', 0.25));
    point('pointermove', ...on('bar', 0.5));
    point('pointerup', ...on('bar', 0.5));
    show(q('bar', 2), [unequal], control!.kept());
    expect(marked()).toBe(0);
  });
  it('before a miss nothing marks the parts and no cut is pulled to its place', () => {
    show(q('bar', 2));
    tap(...on('bar', 0.47));
    expect(made()[0]!.at).toBeCloseTo(0.47);
    expect(root.querySelectorAll('[data-guide], .cut-count')).toHaveLength(0);
    expect(new Set([...root.querySelectorAll('[data-part] > path:first-child')].map((p) => p.getAttribute('fill'))).size).toBe(1);
  });
  it('after a miss, Turn turns the dots of an uncut cake, and a cut lands only on a dot of its own way', () => {
    show(q('square', 3), [unequal]);
    const dots = () => [...root.querySelectorAll('[data-guide]')].map((d) => Number(d.getAttribute('cy')));
    expect(new Set(dots()).size).toBe(1);
    tool('turn').click();
    expect(new Set(dots()).size).toBe(2);
    tap(...on('square', 0.5, 0.3));
    expect(made()[0]!.on).toBe('y');
    expect(made()[0]!.at).toBeCloseTo(1 / 3);
    show(q('square', 4), [unequal]);
    tap(...on('square', 0.06));
    expect(made()[0]!.at).toBeCloseTo(0.06);
  });
  it('after a miss, a cut right through a pizza lands on the dot by the finger, not on the one across', () => {
    show(q('circle', 2), [unequal]);
    tap(CUT_BOX.width / 2 + 3, CUT_BOX.height / 2 + 70);
    expect(made()).toEqual([{ on: 'turn', at: 180 }]);
  });
  it('takes five cuts and no more', () => {
    show(q('bar', 4));
    for (const at of [0.1, 0.26, 0.42, 0.58, 0.74, 0.9]) tap(...on('bar', at));
    expect(made()).toHaveLength(5);
  });
  it('stays still for a touch after an unhelped miss', () => {
    root = document.createElement('div');
    root.append(equalCuts.render(document, { ...at(q('bar', 2), []), phase: { kind: 'moveOn' } } as never, decor));
    control = attachCutting(root, { cuts: [{ on: 'x', at: 0.2 }], across: false } satisfies Cutting);
    tap(...on('bar', 0.6));
    expect(made()).toEqual([{ on: 'x', at: 0.2 }]);
    expect(root.querySelectorAll('[data-guide], .cut-count')).toHaveLength(0);
  });
});
