// @vitest-environment happy-dom
// Rule book (docs/teaching/rules.md), held in this file: R19 and R85: nothing drawn gives a part of the bond away.
/**
 * Shifting a ten (issue #49): with every number masked, the page before each part is the same for every fact
 * at the blank, numerals and missing stages, so nothing drawn (a picture, a ring, a box, a number's length)
 * carries an answer; a delayed check looks exactly like practice; and an unhelped miss says "Next one." and
 * leaves the page as that part was asked. Its own file: shift-hidden.test.ts draws thousands of pages too.
 */
import { describe, expect, it } from 'vitest';
import { factsForSkill } from '../../engine';
import { SKILL, WHENS, at, masked, page, parts, said } from './shift-test-support';
import { HEAVY_MS, nextTask } from '../../test-support';

describe('shifting a ten: with every number masked, the page is the same for every fact', () => {
  for (const stage of ['blank', 'numerals', 'missing'] as const) {
    it(`${stage}: before each part, in practice, in a check and after an unhelped miss; a check looks like practice`, async () => {
      const facts = factsForSkill(SKILL).map((f) => (f.kind === 'shift-ten' ? f.n : NaN));
      for (const w of WHENS) {
        // Kept as text: no page is held while the next is drawn.
        const first = masked(page(at(facts[0]!, stage, w)));
        for (const n of facts) {
          await nextTask();
          const other = masked(page(at(n, stage, w)));
          if (other !== first) expect(other, `${n} before part ${w.before} ${w.kind}${w.missed ? ' missed' : ''}`).toBe(first);
        }
      }
      for (const before of parts(43).keys()) {
        const check = at(43, stage, { before, kind: 'check', missed: false });
        expect(page(check).outerHTML).toBe(page(at(43, stage, { before, kind: 'practice', missed: false })).outerHTML);
        const miss = at(43, stage, { before, kind: 'check', missed: true });
        expect(said(miss)).toBe('Next one.');
        expect(masked(page(miss))).toBe(masked(page(check)));
      }
    }, HEAVY_MS);
  }
});
