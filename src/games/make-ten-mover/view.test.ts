// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildQuestion, type Fact, type QuestionSpec, type SkillId, type Stage } from '../../engine';
import { type RunnerEvent, type RunnerState } from '../../session';
import { partSteps, present, presentSteps } from './present';
import { renderMakeTenMover } from './view';
import { along, begin, drive, walk } from '../../test-support';

const T0 = 1_000;
const add = (a: number, b: number, stage: Stage = 'counters'): QuestionSpec => buildQuestion({ skill: 'g1-add-across-10', stage, fact: { kind: 'add', a, b }, flashMs: 3000 });
const runner = (question: QuestionSpec): RunnerState => begin(question, { now: T0, presentSteps, partSteps });
const render = (s: RunnerState) => renderMakeTenMover(document, present(s), { cheer: (d: Document) => d.createElement('span') });
const tap = (value: number): RunnerEvent => ({ type: 'tap', value, now: T0 });
const moved: RunnerEvent = { type: 'presented', now: T0 };
/** The group's highlight held, then its move: two steps (rules R49, R131). */
const past: RunnerEvent[] = [moved, moved];
const keys = (el: Element) => [...el.querySelectorAll('.num-btn')].map((b) => Number(b.getAttribute('data-value')));
/** The pad's kept place: the largest pad the question answers on. */
const kept = (el: Element) => el.querySelector('.pad.off')?.getAttribute('data-size') ?? null;

describe('Make-ten mover view', () => {
  it('the first part: the picture, and the 0 to 10 pad standing in the 0 to 20 pad’s kept place', () => {
    const el = render(runner(add(8, 6)));
    expect(el.querySelectorAll('.picture.make-ten svg.make-ten')).toHaveLength(1);
    expect(keys(el)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(kept(el)).toBe('21');
    expect(el.querySelector('.moving')).toBeNull();
  });

  it('while the group is highlighted and while it moves, nothing can be answered and the pad’s place is kept; then the 0 to 20 pad', () => {
    const held = render(drive(runner(add(8, 6)), [tap(2)]));
    expect(held.querySelectorAll('.held')).toHaveLength(1);
    expect(keys(held)).toEqual([]);
    expect(kept(held)).toBe('21');
    const moving = render(drive(runner(add(8, 6)), [tap(2), moved]));
    expect(moving.querySelectorAll('.moving')).toHaveLength(1);
    expect(keys(moving)).toEqual([]);
    expect(kept(moving)).toBe('21');
    const asked = render(drive(runner(add(8, 6)), [tap(2), ...past]));
    expect(asked.querySelector('.moving')).toBeNull();
    expect(keys(asked)).toEqual(Array.from({ length: 21 }, (_, i) => i));
    expect(asked.querySelector('.pad-slot')).toBeNull();
    expect(asked.querySelectorAll('[data-cell="ten"]')).toHaveLength(10);
  });

  it('the picture is the same element shape, at one size, in every state of a question', () => {
    const states = [[], [tap(2)], [tap(2), ...past], [tap(2), ...past, tap(14)]].map((e) => render(drive(runner(add(8, 6)), e)));
    const boxes = states.map((el) => el.querySelector('.picture svg')!.getAttribute('viewBox'));
    expect(new Set(boxes).size).toBe(1);
    expect(states.map((el) => el.querySelector('.picture')!.className)).toEqual(Array(4).fill('picture make-ten'));
  });

  it('a celebration: the card with the work (the bond of 6 as 2 and 4, then 8 + 2 = 10 and 10 + 4 = 14), the made ten under it', () => {
    const el = render(drive(runner(add(8, 6)), [tap(2), ...past, tap(14)]));
    // Was 8 + 6 = 14 alone on the card.
    const bond = el.querySelector('.celebrate .work-bond svg.bond')!;
    expect([...bond.querySelectorAll('[data-value]')].map((t) => t.textContent)).toEqual(['6', '2', '4']);
    expect(bond.querySelectorAll('[data-line]')).toHaveLength(2);
    expect([...el.querySelectorAll('.celebrate .work-steps .step')].map((s) => s.textContent)).toEqual(['8+2=10', '10+4=14']);
    expect(el.querySelectorAll('[data-cell="ten"]')).toHaveLength(10);
  });

  it('after a helped wrong total the work stands beside the equation, in the same panel', () => {
    const el = render(drive(runner(add(8, 6, 'numerals')), [tap(13)]));
    const panel = el.querySelector('.numerals')!;
    expect(panel.querySelector('.tok.box')).not.toBeNull();
    expect([...panel.querySelectorAll('.work:not(.place) .step')].map((s) => s.textContent)).toEqual(['8+2=10', '10+4=']);
    // Under it, in the same place, the work's kept place: hidden, the work's shape with the answer's room,
    // every digit a figure space, so no number is in it.
    const place = panel.querySelector('.work-slot > .work.place')!;
    expect(place.getAttribute('aria-hidden')).toBe('true');
    expect([...place.querySelectorAll('.step')].map((s) => s.textContent)).toEqual([' + =  ', '  + =  ']);
    // The counters stage has no equation: the work has the panel to itself, above the picture.
    const counters = render(drive(runner(add(8, 6)), [tap(2), ...past, tap(13)]));
    expect(counters.querySelector('.numerals .work')).not.toBeNull();
    expect(counters.querySelectorAll('.numerals > .tok')).toHaveLength(0);
  });

  it('a written question: the equation, and the model’s place kept hidden and empty until the model is shown', () => {
    const el = render(runner(add(8, 6, 'missing')));
    expect(el.querySelector('.mtm-stage')!.classList.contains('written')).toBe(true);
    expect([...el.querySelectorAll('.numerals > .tok')].map((t) => t.textContent).join('')).toBe('8+=14');
    expect(el.querySelector('.numerals .work:not(.place)')).toBeNull();
    // The work's place is kept, hidden from sight and from a screen reader.
    expect(el.querySelector('.numerals .work-slot > .work.place')!.getAttribute('aria-hidden')).toBe('true');
    const room = el.querySelector('.picture.room')!;
    expect(room.getAttribute('aria-hidden')).toBe('true');
    expect(room.querySelectorAll('[data-cell]')).toHaveLength(0);
    expect(keys(el)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const helped = render(drive(runner(add(8, 6, 'missing')), [tap(5)]));
    expect(helped.querySelector('.picture.room')).toBeNull();
    expect(helped.querySelectorAll('.picture [data-cell="one"]')).toHaveLength(14);
    expect(helped.querySelector('.picture')!.className).toBe('picture make-ten');
  });

  it('87 + 7: the total on the tens and ones pad, nothing picked, in the 0 to 20 pad’s place; the move keeps that place', () => {
    const q = buildQuestion({ skill: 'g1-add-across-next-ten', stage: 'counters', fact: { kind: 'add-across', a: 87, b: 7 }, flashMs: 3000 });
    const first = render(runner(q));
    expect(keys(first)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(kept(first)).toBe('21');
    expect(first.querySelectorAll('[data-small-ten]')).toHaveLength(8);
    expect(kept(render(drive(runner(q), [tap(3)])))).toBe('21');
    const asked = render(drive(runner(q), [tap(3), ...past]));
    const pad = asked.querySelector('.pad.tens-ones-pad:not(.off)')!;
    expect(pad).not.toBeNull();
    expect(pad.querySelectorAll('[aria-pressed="true"]')).toHaveLength(0);
    expect(asked.querySelectorAll('.num-btn[data-value]')).toHaveLength(0);
    expect(asked.querySelectorAll('[data-small-ten]')).toHaveLength(9);
    // The picture is one size throughout.
    const boxes = [first, asked].map((el) => el.querySelector('.picture svg')!.getAttribute('viewBox'));
    expect(new Set(boxes).size).toBe(1);
  });

  it('the next ten: the tens and ones picture; a written question keeps its empty place', () => {
    const q = buildQuestion({ skill: 'g1-next-ten', stage: 'counters', fact: { kind: 'next-ten', n: 65 }, flashMs: 3000 });
    const el = render(runner(q));
    expect(el.querySelectorAll('.picture.tens-and-ones svg.tens-and-ones')).toHaveLength(1);
    expect(keys(el)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const m = buildQuestion({ skill: 'g1-next-ten', stage: 'missing', fact: { kind: 'next-ten', n: 65 }, flashMs: 3000 });
    const room = render(runner(m)).querySelector('.picture.tens-and-ones.room')!;
    expect(room.getAttribute('aria-hidden')).toBe('true');
    expect(room.querySelector('[data-counters]')!.getAttribute('visibility')).toBe('hidden');
    expect(room.querySelectorAll('[data-cell="more"]')).toHaveLength(0);
  });

  it('within 100 the stage is marked tall (the stylesheet moves the equation and the card under the picture in landscape); 8 + 6 is not', () => {
    const stage = (q: QuestionSpec) => render(runner(q)).querySelector('.mtm-stage')!.classList.contains('tall');
    expect(stage(add(8, 6))).toBe(false);
    expect(stage(add(8, 6, 'numerals'))).toBe(false);
    for (const s of ['counters', 'blank', 'numerals', 'missing'] as const) {
      expect(stage(buildQuestion({ skill: 'g1-add-across-next-ten', stage: s, fact: { kind: 'add-across', a: 87, b: 7 }, flashMs: 3000 })), s).toBe(true);
      expect(stage(buildQuestion({ skill: 'g1-next-ten', stage: s, fact: { kind: 'next-ten', n: 65 }, flashMs: 3000 })), s).toBe(true);
    }
  });

  it('the stage element says which stage the question is at, in every state of it, so a phone layout can give each stage its room', () => {
    const facts: [SkillId, Fact][] = [
      ['g1-add-across-10', { kind: 'add', a: 8, b: 6 }],
      ['g1-add-across-10-five-and-five', { kind: 'add', a: 9, b: 6, split: 'fives' }],
      ['g1-subtract-across-10', { kind: 'subtract', total: 14, take: 6, method: 'take-to-ten' }],
      ['g1-add-across-next-ten', { kind: 'add-across', a: 87, b: 7 }],
      ['g1-shift-a-ten', { kind: 'shift-ten', n: 43 }],
      ['g1-subtract-within-100', { kind: 'subtract-across', a: 25, b: 6 }],
    ];
    for (const [skill, fact] of facts) {
      for (const stage of ['counters', 'blank', 'numerals', 'missing'] as const) {
        const q = buildQuestion({ skill, stage, fact, flashMs: 3000 });
        for (const path of ['right', 'fixed', 'wrong'] as const) {
          for (const s of walk(runner(q), along(path), { now: T0 })) {
            const marks = [...render(s).querySelectorAll('[data-stage]')].map((m) => [m.className.split(' ')[0], m.getAttribute('data-stage')]);
            expect(marks, `${skill} ${stage} ${path} ${s.phase.kind}`).toEqual([['mtm-stage', stage]]);
          }
        }
      }
    }
  });

  it('subtracting: the whole is one tap target until tapped; then each group is highlighted and moves with nothing to answer; then the 0 to 10 pad', () => {
    const q = buildQuestion({ skill: 'g1-subtract-across-10', stage: 'counters', fact: { kind: 'subtract', total: 14, take: 6, method: 'take-to-ten' }, flashMs: 3000 });
    // The tap, then each group's highlight and move (R49, R131).
    const after = (n: number) => Array<RunnerEvent>(n).fill(moved);
    const states = [[], after(2), after(4), after(5), [...after(5), tap(8)]].map((e) => render(drive(runner(q), e)));
    const [before, first, second, asked, celebrated] = states as [HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement];
    for (const n of [1, 3]) {
      const held = render(drive(runner(q), after(n)));
      expect(held.querySelectorAll('.held'), String(n)).toHaveLength(1);
      expect(keys(held)).toEqual([]);
      expect(kept(held)).toBe('11');
    }
    const target = before.querySelector('button[data-present]')!;
    expect(target).not.toBeNull();
    expect(target.querySelectorAll('.picture.take-across-ten svg.take-across-ten')).toHaveLength(1);
    expect(keys(before)).toEqual([]);
    for (const el of [first, second]) {
      expect(el.querySelector('[data-present]')).toBeNull();
      expect(el.querySelectorAll('.moving')).toHaveLength(1);
      expect(keys(el)).toEqual([]);
      expect(kept(el)).toBe('11');
    }
    expect(first.querySelector('.moving')!.getAttribute('data-from')).toBe('second');
    expect(second.querySelector('.moving')!.getAttribute('data-from')).toBe('first');
    expect(asked.querySelector('.moving')).toBeNull();
    expect(asked.querySelectorAll('[data-cover]')).toHaveLength(1);
    expect(keys(asked)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    // After the answer the cover lifts.
    expect(celebrated.querySelectorAll('[data-cover]')).toHaveLength(0);
    expect(celebrated.querySelector('.celebrate .maths')!.textContent).toBe('14−6=8');
    // One picture at one size, and the stage marked tall, in every state.
    expect(new Set(states.map((el) => el.querySelector('.picture svg')!.getAttribute('viewBox'))).size).toBe(1);
    for (const el of states) expect(el.querySelector('.mtm-stage')!.classList.contains('tall')).toBe(true);
  });

  it('subtracting, written: the equation and the model’s place, kept hidden and empty', () => {
    const q = buildQuestion({ skill: 'g1-subtract-from-ten', stage: 'missing', fact: { kind: 'subtract', total: 14, take: 6, method: 'take-from-ten' }, flashMs: 3000 });
    const el = render(runner(q));
    expect(el.querySelector('.numerals')!.textContent).toBe('14−=8');
    const room = el.querySelector('.picture.take-across-ten.room')!;
    expect(room.getAttribute('aria-hidden')).toBe('true');
    expect(room.querySelectorAll('[data-cell], circle')).toHaveLength(0);
    const helped = render(drive(runner(q), [tap(5)]));
    expect(helped.querySelector('.picture.room')).toBeNull();
    expect(helped.querySelectorAll('.picture.take-across-ten [data-cover]')).toHaveLength(0);
  });
});

describe('a hidden room shows nothing', () => {
  const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../../app/styles.css'), 'utf8');

  it('the model’s place, kept while a written question is asked, hides everything in it, even what its picture draws as visible', () => {
    const written = [
      add(8, 6, 'missing'),
      add(8, 6, 'numerals'),
      buildQuestion({ skill: 'g1-add-across-next-ten', stage: 'numerals', fact: { kind: 'add-across', a: 87, b: 7 }, flashMs: 3000 }),
      buildQuestion({ skill: 'g1-add-across-next-ten', stage: 'missing', fact: { kind: 'add-across', a: 22, b: 9 }, flashMs: 3000 }),
      buildQuestion({ skill: 'g1-next-ten', stage: 'missing', fact: { kind: 'next-ten', n: 65 }, flashMs: 3000 }),
      buildQuestion({ skill: 'g1-subtract-missing-part', stage: 'numerals', fact: { kind: 'subtract', total: 14, take: 6, method: 'missing-part' }, flashMs: 3000 }),
    ];
    let visibleInRoom = 0;
    for (const q of written) {
      const room = render(runner(q)).querySelector('.picture.room');
      expect(room, q.itemKey).not.toBeNull();
      // A picture may mark parts of itself visible (8 + 6's dashed place does), which beats a hidden parent,
      visibleInRoom += room!.querySelectorAll('[visibility="visible"]').length;
    }
    expect(visibleInRoom).toBeGreaterThan(0);
    // so the stylesheet hides the room and everything in it: nothing in it can show itself.
    expect(css).toMatch(/\.picture\.room, \.picture\.room \* \{ visibility: hidden; \}/);
  });

  it('the work’s kept place holds no number: the answer is nowhere in the page until the work is shown', () => {
    const across = (stage: Stage, a: number, b: number) => buildQuestion({ skill: 'g1-add-across-next-ten', stage, fact: { kind: 'add-across', a, b }, flashMs: 3000 });
    for (const q of [add(8, 6, 'numerals'), add(8, 6, 'missing'), across('numerals', 87, 7), across('missing', 22, 9)]) {
      const panel = render(runner(q)).querySelector('.numerals')!;
      const place = panel.querySelector('.work-slot > .work.place')!;
      expect(place, q.itemKey).not.toBeNull();
      // Every piece of text in the panel, and everything it would say, as whole numbers.
      const texts = [...panel.querySelectorAll('*')].flatMap((e) => [
        ...[...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent ?? ''),
        e.getAttribute('aria-label') ?? '',
      ]);
      const numbers = texts.flatMap((t) => t.match(/\d+/g) ?? []);
      expect(numbers, q.itemKey).not.toContain(String(q.expected[0]));
      expect(place.textContent, q.itemKey).not.toMatch(/\d/);
      expect(place.querySelector('[aria-label]'), q.itemKey).toBeNull();
    }
  });
});

describe('Make-ten mover view: "total" is labelled once, on the equation (owner decision)', () => {
  it('at the missing stage the equation labels part, part, total and the work\'s bond only part, part, in help and with the answer', () => {
    const labelsIn = (el: Element | null) => (el ? [...el.querySelectorAll('[data-label]')].map((t) => t.getAttribute('data-label')) : null);
    const across = buildQuestion({ skill: 'g1-add-across-next-ten', stage: 'missing', fact: { kind: 'add-across', a: 87, b: 7 }, flashMs: 3000 });
    for (const q of [add(8, 6, 'missing'), across]) {
      const wrong = q.expected[0]! - 1;
      for (const events of [[tap(wrong)], [tap(wrong), tap(wrong)]]) {
        const el = render(drive(runner(q), events));
        expect([...el.querySelectorAll('.numerals > .tok')].map((t) => t.getAttribute('data-label')), q.itemKey).toEqual(['part', null, 'part', null, 'total']);
        expect(labelsIn(el.querySelector('.numerals > .work-slot > .work:not(.place) svg.bond')), q.itemKey).toEqual(['part', 'part']);
        expect(labelsIn(el.querySelector('.numerals > .work-slot > .work.place svg.bond')), q.itemKey).toEqual(['part', 'part']);
      }
    }
  });
});

describe('Make-ten mover view, subtracting: "total" is labelled once, on the equation (owner decision, 2026-11-11)', () => {
  const sub = (method: 'take-to-ten' | 'take-from-ten' | 'missing-part', stage: Stage) => {
    const skill = { 'take-to-ten': 'g1-subtract-across-10', 'take-from-ten': 'g1-subtract-from-ten', 'missing-part': 'g1-subtract-missing-part' }[method] as 'g1-subtract-across-10';
    return buildQuestion({ skill, stage, fact: { kind: 'subtract', total: 14, take: 6, method }, flashMs: 3000 });
  };
  it('a labelled equation\'s question shows one "total", on the equation, in help and with the answer; the picture\'s bond labels part, part', () => {
    const cases = [sub('take-to-ten', 'missing'), sub('take-from-ten', 'missing'), sub('missing-part', 'missing'), sub('missing-part', 'numerals')];
    for (const q of cases) {
      const wrong = q.expected[0]! + 1;
      for (const events of [[], [tap(wrong)], [tap(wrong), tap(wrong)]]) {
        const el = render(drive(runner(q), events));
        const at = `${q.itemKey} ${q.stage} after ${events.length}`;
        expect([...el.querySelectorAll('[data-label="total"]')].map((t) => (t.closest('svg') ? 'bond' : 'equation')), at).toEqual(['equation']);
        if (events.length > 0) expect([...el.querySelectorAll('.picture svg [data-label]')].map((t) => t.getAttribute('data-label')), at).toEqual(['part', 'part']);
      }
    }
  });
});

describe('Make-ten mover view: the equation never moves when the work joins it (a layout test without a browser)', () => {
  const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../../app/styles.css'), 'utf8');
  /** The panel's shape: its classes, its equation tokens, and the work's kept place (what sizes the panel). */
  const shape = (el: Element) => {
    const panel = el.querySelector('.numerals')!;
    const place = panel.querySelector(':scope > .work-slot > .work.place');
    return {
      cls: panel.className,
      toks: [...panel.querySelectorAll(':scope > .tok')].map((t) => `${t.className}|${t.textContent}|${t.getAttribute('data-label') ?? ''}`),
      place: place ? `${place.className}|${place.textContent}` : null,
    };
  };
  it('every state of a written adding question has the same panel: the same equation and the same kept place for the work, the shown work standing over it', () => {
    const across = (stage: Stage) => buildQuestion({ skill: 'g1-add-across-next-ten', stage, fact: { kind: 'add-across', a: 87, b: 7 }, flashMs: 3000 });
    for (const q of [add(8, 6, 'numerals'), add(8, 6, 'missing'), across('numerals'), across('missing')]) {
      const wrong = q.expected[0]! - 1;
      const states = [[], [tap(wrong)], [tap(wrong), tap(wrong)]].map((e) => render(drive(runner(q), e)));
      const first = shape(states[0]!);
      expect(first.place, q.itemKey).not.toBeNull();
      for (const s of states) expect(shape(s), `${q.stage} ${q.itemKey}`).toEqual(first);
      // Once shown, the work is in the same grid cell as its place, and labelled the same.
      for (const s of states.slice(1)) {
        const shown = s.querySelector('.numerals > .work-slot > .work:not(.place)')!;
        expect(shown.classList.contains('labels'), q.itemKey).toBe(q.stage === 'missing');
      }
    }
    expect(css).toMatch(/\.work-slot \{ display: grid; \}/);
    expect(css).toMatch(/\.work-slot > \.work \{ grid-area: 1 \/ 1; \}/);
    expect(css).toMatch(/\.work\.place, \.work\.place \* \{ visibility: hidden; \}/);
  });
});

describe('five and five in the view (issue #18): only two-bond work is marked, and the stage is laid out as for 8 + 6', () => {
  const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../../app/styles.css'), 'utf8');
  const fives = (a: number, b: number, stage: Stage = 'counters'): QuestionSpec => buildQuestion({ skill: 'g1-add-across-10-five-and-five', stage, fact: { kind: 'add', a, b, split: 'fives' }, flashMs: 3000 });
  const other = (a: number, b: number, stage: Stage = 'counters'): QuestionSpec => buildQuestion({ skill: 'g1-add-across-10-other-way', stage, fact: { kind: 'add', a, b, split: 'first' }, flashMs: 3000 });

  it('work with one bond carries no data-bonds, so the stylesheet\'s two-bond rules never reach the other ways\' work', () => {
    // A wrong total (help with the work), then the celebration, for the first way, the other way and across the next ten.
    const across = buildQuestion({ skill: 'g1-add-across-next-ten', stage: 'numerals', fact: { kind: 'add-across', a: 87, b: 7 }, flashMs: 3000 });
    const cases = [
      [add(8, 6, 'numerals'), 13, 14],
      [other(9, 6, 'numerals'), 14, 15],
      [across, 93, 94],
    ] as const;
    for (const [q, wrong, right] of cases) {
      for (const events of [[tap(wrong)], [tap(right)]]) {
        const el = render(drive(runner(q), events));
        const works = [...el.querySelectorAll('.work')];
        expect(works.length, q.itemKey).toBeGreaterThan(0);
        for (const w of works) {
          expect(w.hasAttribute('data-bonds'), q.itemKey).toBe(false);
          expect(w.querySelectorAll('.work-bond svg.bond'), q.itemKey).toHaveLength(1);
        }
      }
    }
    // Five and five's work has the attribute, with both bonds in the one bond box.
    for (const events of [[tap(14)], [tap(15)]]) {
      const el = render(drive(runner(fives(9, 6, 'numerals')), events));
      for (const w of el.querySelectorAll('.work')) {
        expect(w.getAttribute('data-bonds')).toBe('side-by-side');
        expect(w.querySelectorAll('.work-bond svg.bond')).toHaveLength(2);
      }
    }
    // Every two-bond rule in the stylesheet is scoped by the attribute.
    for (const rule of css.match(/^[^\n{]*work-bond[^\n{]*\{/gm) ?? []) if (/display: flex; gap: 0\.12em|flex-direction: column/.test(css.slice(css.indexOf(rule), css.indexOf('}', css.indexOf(rule))))) expect(rule).toContain('[data-bonds');
  });

  it('is never `tall`, at any stage or state, so its panel and card stand where 8 + 6\'s do and its landscape gap rule applies', () => {
    for (const stage of ['counters', 'blank', 'numerals', 'missing'] as const) {
      const q = fives(9, 6, stage);
      const runs = stage === 'counters' ? [[], [tap(5)], [tap(5), tap(14)], [tap(5), tap(15)]] : [[], [tap(0)], [tap(q.expected[0]!)]];
      for (const e of runs) {
        const el = render(drive(runner(q), e));
        const st = el.querySelector('.mtm-stage')!;
        expect(st.classList.contains('tall'), `${stage} ${e.length}`).toBe(false);
        expect(el.querySelector('.picture.five-and-five'), `${stage} ${e.length}`).not.toBeNull();
      }
    }
    // The stylesheet rule that depends on it: a stage that is not written and holds this picture.
    expect(css).toMatch(/\.mtm-stage:not\(\.written\):has\(\.picture\.five-and-five\) \{ gap: 12px; \}/);
  });
});
