// @vitest-environment happy-dom
// Rule book (docs/teaching/rules.md), held in this file: R19 and R85: the bonds before and after the shift are asked, never shown first.
// R49, R131: the ten is highlighted before it shifts, only once the first step is given, and the highlight gives nothing away.
/**
 * Shifting a ten (issue #49), the hidden-picture rule: before each part is answered, the page holds neither
 * part still to come anywhere, in its text or its attributes (classes, labels, data and styles included), for
 * every one of the 27 facts at every stage, in practice and in a delayed check, and after an unhelped miss.
 * The pads hold every number by design and are left out. At the counters stage the picture is the quantities
 * by design (four small tens and 3, then the moved ten beside the 3): its drawing is not searched, its text
 * and labels are. That the drawing carries no answer at the other stages is shift-masked.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { factsForSkill } from '../../engine';
import { SKILL, STAGES, STEP_TWO, WHENS, at, atHold, numbersIn, page, parts } from './shift-test-support';
import { HEAVY_MS, nextTask } from '../../test-support';

describe('shifting a ten: the page holds no part before it is given', () => {
  for (const stage of STAGES) {
    it(`${stage}: before each part, neither it nor a later part is in the page, for all 27 facts, in practice, in a check, and after an unhelped miss`, async () => {
      for (const f of factsForSkill(SKILL)) {
        await nextTask();
        const n = f.kind === 'shift-ten' ? f.n : NaN;
        for (const w of WHENS) {
          const el = page(at(n, stage, w));
          // The bond's arrow after the shift is marked 10, the ten that moved, for every fact (the owner's option A):
          // it is the move, not a part. For 21 to 29 the tens part left is 10 too (judgement, docs/app.md).
          el.querySelectorAll('[data-shift-arrow] text').forEach((t) => expect(t.textContent).toBe('10'));
          el.querySelectorAll('[data-shift-arrow]').forEach((a) => a.remove());
          const pending = parts(n).slice(w.before).map(String);
          // The number written whole (43) is not a part; a crossed-out number is one already given.
          expect(numbersIn(el).filter((x) => pending.includes(x)), `${n} ${stage} before part ${w.before} ${w.kind}${w.missed ? ' missed' : ''}`).toEqual([]);
        }
      }
    }, HEAVY_MS);
  }

  it('counters, the ten highlighted before it shifts (R49, R131): only once the first step is given; the page holds no part after the shift, nothing is crossed out or ringed yet, one gold tile under the last small ten; a check looks like practice', async () => {
    const style43 = page(atHold(43, 'practice')).querySelector('.held')!.getAttribute('style');
    for (const f of factsForSkill(SKILL)) {
      await nextTask();
      const n = f.kind === 'shift-ten' ? f.n : NaN;
      const held = atHold(n, 'practice');
      expect(held.phase, String(n)).toEqual({ kind: 'present', step: 0, part: STEP_TWO });
      const el = page(held);
      // The held group's style is its timing and lift, the same for every fact (24 lifts 14 units, and 14 is a part
      // of 24 after the shift): read apart, and then left out of the search.
      const group = el.querySelector('.held')!;
      expect(group.getAttribute('style'), String(n)).toBe(style43);
      group.removeAttribute('style');
      const pending = parts(n).slice(STEP_TWO).map(String);
      expect(numbersIn(el).filter((x) => pending.includes(x)), String(n)).toEqual([]);
      expect(el.querySelectorAll('.held [data-highlight]'), String(n)).toHaveLength(1);
      expect(el.querySelectorAll('.held [data-small-ten]'), String(n)).toHaveLength(1);
      expect(el.querySelector('[data-cross], [data-asking], [data-shifted-ten], .num-btn'), String(n)).toBeNull();
      const check = page(atHold(n, 'check'));
      check.querySelector('.held')!.removeAttribute('style');
      expect(check.outerHTML, String(n)).toBe(el.outerHTML);
    }
  }, HEAVY_MS);

  it('counters: the picture is the quantities by design (four small tens and 3, then the moved ten beside the 3); it writes no number', () => {
    for (const before of parts(43).keys()) {
      const el = page(at(43, 'counters', { before, kind: 'practice', missed: false }));
      expect(el.querySelectorAll('.picture.shift-ten [data-small-ten]')).toHaveLength(4);
      expect(el.querySelectorAll('.picture.shift-ten [data-shifted-ten]')).toHaveLength(before < STEP_TWO ? 0 : 1);
      expect(el.querySelectorAll('.picture text')).toHaveLength(0);
    }
  });
});
