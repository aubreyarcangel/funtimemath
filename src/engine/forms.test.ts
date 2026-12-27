/**
 * One quantity in two parts matched to its bond or equation (Many ways;
 * docs/teaching/many-ways.md): the skills, their facts and cards, their
 * answers, and what they do to unlocking, grade 1 placement, grade complete
 * and saves from before they existed.
 */
import { describe, expect, it } from 'vitest';
import { adultSummary } from './summary';
import { dueChecks } from './checks';
import { DEFAULTS } from './config';
import { FORMS_PLACE, buildQuestion, factKey, factsForSkill, type Fact } from './items';
import { deserialize, serialize } from './persistence';
import { planSession, unlockedGames } from './plan';
import { recordAnswer } from './record';
import { seededRng } from './rng';
import { getSkill, skillsForGrade, SKILLS, type SkillId } from './skills';
import { createChildState, isStageOffered, placementTrackStage, setGrade, type ChildState } from './state';
import { at, ok, passAllGates, passGate, play } from './test-helpers';
import { tryOutState } from './tryout';

const NOW = at(2026, 11, 20);
const FORMS: readonly SkillId[] = ['k-forms-to-5', 'k-forms-to-10', 'k-forms-teens'];
type FormsFact = Extract<Fact, { kind: 'forms' }>;
const formsFacts = (skill: SkillId) => factsForSkill(skill) as readonly FormsFact[];
const PLACES = [FORMS_PLACE.first, FORMS_PLACE.second, FORMS_PLACE.third] as const;
const same = (p: readonly number[], q: readonly number[]) => p[0] === q[0] && p[1] === q[1];
const swapped = (p: readonly number[], q: readonly number[]) => p[0] === q[1] && p[1] === q[0];
const total = (p: readonly number[]) => p[0]! + p[1]!;
/** Where the counters' parts are, in their order: the right card. */
const rightPlace = (f: FormsFact) => f.cards.findIndex((c) => same(c, [f.a, f.b]));
const name = (f: FormsFact) => `${f.a}+${f.b} ${f.card} [${f.cards.map((c) => c.join('+')).join(', ')}]`;

describe('the forms skills', () => {
  it('are three kindergarten skills in Many ways, at the counters stage only, with no speed stage and no flash', () => {
    for (const id of FORMS) {
      const def = getSkill(id);
      expect(def.game, id).toBe('many-ways');
      expect(def.grade, id).toBe('K');
      expect(def.stages, id).toEqual(['counters']);
      expect(def.speed, id).toBe(false);
      expect(def.flashCounters, id).toBe(false);
    }
  });

  it('have no grade 1 skill of their own: a grade 1 child meets them as placement; grade 2 has one, 21 to 99', () => {
    expect(SKILLS.filter((s) => s.game === 'many-ways').map((s) => s.id)).toEqual([...FORMS, 'g2-forms-two-digit']);
  });

  it('draw a five frame within 5, a ten frame within 10, and two ten frames for the teens', () => {
    expect(FORMS.map((id) => getSkill(id).frame)).toEqual(['five-frame', 'ten-frame', 'two-ten-frames']);
  });

  it('each follows the frame and the bond of its range, through counters', () => {
    expect(getSkill('k-forms-to-5').prerequisites).toEqual(['k-join-to-5']);
    expect(getSkill('k-forms-to-10').prerequisites).toEqual(['k-forms-to-5', 'k-join-to-10']);
    expect(getSkill('k-forms-teens').prerequisites).toEqual(['k-forms-to-10', 'k-teens']);
    for (const id of FORMS) expect(getSkill(id).prerequisiteStage, id).toBeUndefined();
  });
});

describe('the facts and their cards', () => {
  it('each skill has between 40 and 160 facts, every one with its own key', () => {
    for (const id of FORMS) {
      const facts = formsFacts(id);
      expect(facts.length, id).toBeGreaterThanOrEqual(40);
      expect(facts.length, id).toBeLessThanOrEqual(160);
      expect(new Set(facts.map(factKey)).size, id).toBe(facts.length);
    }
  });

  it('within 5: two parts of at least 1, totals 2 to 5, every pair, on bond cards with the total blank', () => {
    const facts = formsFacts('k-forms-to-5');
    for (const f of facts) {
      expect(f.card).toBe('bond');
      expect(f.a).toBeGreaterThanOrEqual(1);
      expect(f.b).toBeGreaterThanOrEqual(1);
    }
    const pairs = new Set(facts.map((f) => `${f.a}+${f.b}`));
    for (let t = 2; t <= 5; t++) for (let a = 1; a < t; a++) expect(pairs.has(`${a}+${t - a}`), `${a}+${t - a}`).toBe(true);
    expect([...pairs].every((p) => total(p.split('+').map(Number)) <= 5)).toBe(true);
  });

  it('within 10: totals 6 to 10, every pair, each on bond cards and on equation cards', () => {
    const facts = formsFacts('k-forms-to-10');
    for (const card of ['bond', 'equation'] as const) {
      const pairs = new Set(facts.filter((f) => f.card === card).map((f) => `${f.a}+${f.b}`));
      for (let t = 6; t <= 10; t++) for (let a = 1; a < t; a++) expect(pairs.has(`${a}+${t - a}`), `${card} ${a}+${t - a}`).toBe(true);
      expect(pairs.size, card).toBe(35);
    }
    expect(new Set(facts.map((f) => f.card))).toEqual(new Set(['bond', 'equation']));
  });

  it('the teens: a ten and 1 to 9 ones, on bond cards with the total blank, and from 12 with the ones blank', () => {
    const facts = formsFacts('k-forms-teens');
    for (const f of facts) expect(f.a, name(f)).toBe(10);
    const ones = (card: string) => [...new Set(facts.filter((f) => f.card === card).map((f) => f.b))].sort((x, y) => x - y);
    expect(ones('bond')).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    // 11 with the ones blank would need 1 and 10 as its digit card: the right card's parts the other way round.
    expect(ones('bond-part')).toEqual([2, 3, 4, 5, 6, 7, 8, 9]);
    expect(new Set(facts.map((f) => f.card))).toEqual(new Set(['bond', 'bond-part']));
  });

  it('three cards, exactly one with the counters\' parts in their order; never two the same, never one the other way round of another', () => {
    for (const id of FORMS) {
      for (const f of formsFacts(id)) {
        expect(f.cards, name(f)).toHaveLength(3);
        expect(f.cards.filter((c) => same(c, [f.a, f.b])), name(f)).toHaveLength(1);
        for (const [i, c] of f.cards.entries()) {
          expect(c[0], name(f)).toBeGreaterThanOrEqual(1);
          expect(c[1], name(f)).toBeGreaterThanOrEqual(1);
          for (const d of f.cards.slice(i + 1)) {
            expect(same(c, d), name(f)).toBe(false);
            expect(swapped(c, d), name(f)).toBe(false);
          }
        }
      }
    }
  });

  it('within 5 and 10: one card has the same total with different parts, and one shares the first part, each where the range allows; else a card shares the second part', () => {
    for (const [id, lo, hi] of [['k-forms-to-5', 2, 5], ['k-forms-to-10', 6, 10]] as const) {
      for (const f of formsFacts(id)) {
        const others = f.cards.filter((c) => !same(c, [f.a, f.b]));
        const t = f.a + f.b;
        // Another pair with this total, not the right one and not the right one the other way round.
        const allowsTotal = Array.from({ length: t - 1 }, (_, i) => [i + 1, t - i - 1]).some((p) => !same(p, [f.a, f.b]) && !swapped(p, [f.a, f.b]));
        // Another second part of at least 1 with the first part, its total in the skill's range.
        const allowsFirst = Array.from({ length: hi }, (_, i) => i + 1).some((b) => b !== f.b && f.a + b >= lo && f.a + b <= hi);
        const sameTotal = others.filter((c) => total(c) === t);
        const sharesFirst = others.filter((c) => c[0] === f.a);
        const sharesSecond = others.filter((c) => c[1] === f.b);
        expect(sameTotal, name(f)).toHaveLength(allowsTotal ? 1 : 0);
        expect(sharesFirst, name(f)).toHaveLength(allowsFirst ? 1 : 0);
        expect(sharesSecond, name(f)).toHaveLength(2 - sameTotal.length - sharesFirst.length);
        for (const c of f.cards) {
          expect(total(c), name(f)).toBeGreaterThanOrEqual(lo);
          expect(total(c), name(f)).toBeLessThanOrEqual(hi);
        }
      }
    }
    // The page's examples: counters 3 and 6, the card 7 and 2; counters 5 and 3, the card 5 + ☐ = 7.
    expect(formsFacts('k-forms-to-10').some((f) => f.a === 3 && f.b === 6 && f.cards.some((c) => same(c, [7, 2])))).toBe(true);
    expect(formsFacts('k-forms-to-10').some((f) => f.a === 5 && f.b === 3 && f.card === 'equation' && f.cards.some((c) => same(c, [5, 2])))).toBe(true);
  });

  it('the teens: one card reads the number\'s digits as its parts, and one has the ones a counter out', () => {
    for (const f of formsFacts('k-forms-teens')) {
      const others = f.cards.filter((c) => !same(c, [10, f.b]));
      // A bond with the total blank shows the parts: the digits are 1 and the ones. A bond with the ones blank
      // shows the total and the first part: the digit card has the same total with 1 as its first part.
      const digits = f.card === 'bond' ? [1, f.b] : [1, 9 + f.b];
      expect(others.filter((c) => same(c, digits)), name(f)).toHaveLength(1);
      const out = others.filter((c) => c[0] === 10 && Math.abs(c[1]! - f.b) === 1);
      expect(out, name(f)).toHaveLength(1);
      for (const c of f.cards) expect(total(c), name(f)).toBeLessThanOrEqual(19);
    }
  });

  it('each place holds the right card about a third of the time, in the list and through the real planner', () => {
    for (const id of FORMS) {
      const facts = formsFacts(id);
      for (const i of [0, 1, 2]) {
        const share = facts.filter((f) => rightPlace(f) === i).length / facts.length;
        expect(share, `${id} place ${i}`).toBeGreaterThan(0.3);
        expect(share, `${id} place ${i}`).toBeLessThan(0.37);
      }
      const counts = [0, 0, 0];
      const s = tryOutState('rex', id, 'counters', NOW);
      for (let seed = 1; seed <= 60; seed++) {
        for (const st of planSession(s, 'many-ways', NOW, seededRng(seed)).steps) {
          if (st.type === 'question' && st.question.fact.kind === 'forms') counts[rightPlace(st.question.fact)]!++;
        }
      }
      const all = counts[0]! + counts[1]! + counts[2]!;
      expect(all, id).toBeGreaterThan(500);
      for (const c of counts) {
        expect(c / all, id).toBeGreaterThan(0.25);
        expect(c / all, id).toBeLessThan(0.42);
      }
    }
  });

  it('item keys say the parts, the kind of card and every card in its place', () => {
    const f = formsFacts('k-forms-to-10').find((x) => x.a === 3 && x.b === 6 && x.card === 'bond')!;
    expect(factKey(f)).toBe(`forms:3+6:bond:${f.cards.map((c) => c.join('+')).join('|')}`);
  });
});

describe('the answers: the right card\'s place, then the blank', () => {
  const q = (id: SkillId, f: FormsFact) => buildQuestion({ skill: id, stage: 'counters', fact: f, flashMs: 3000 });

  it('each place sends its own fixed value', () => {
    expect(new Set(PLACES).size).toBe(3);
  });

  it('a bond with the total blank: the total; an equation or a bond with a part blank: the second part', () => {
    for (const id of FORMS) {
      for (const f of formsFacts(id)) {
        const blank = f.card === 'bond' ? f.a + f.b : f.b;
        expect(q(id, f).expected, name(f)).toEqual([PLACES[rightPlace(f)], blank]);
      }
    }
  });

  it('shows the counters on the skill\'s frame, holds them, and needs no hearing', () => {
    for (const id of FORMS) {
      const question = q(id, formsFacts(id)[0]!);
      expect(question.frame).toBe(getSkill(id).frame);
      expect(question.showCounters).toBe(true);
      expect(question.flashMs).toBeNull();
      expect(question.equation).toBe('none');
      expect(question.needsHearing).toBe(false);
    }
  });
});

describe('where Many ways opens', () => {
  it('a kindergarten child opens it with within 5 once the join within 5 passes counters', () => {
    let s = passGate(createChildState('rex'), 'k-see-to-5', 'counters', NOW);
    expect(isStageOffered(s, 'k-forms-to-5', 'counters')).toBe(false);
    expect(unlockedGames(s)).not.toContain('many-ways');
    s = passGate(s, 'k-join-to-5', 'counters', NOW);
    expect(isStageOffered(s, 'k-forms-to-5', 'counters')).toBe(true);
    expect(unlockedGames(s)).toContain('many-ways');
  });

  it('within 10 waits for within 5 and the join within 10; the teens wait for within 10 and the teens', () => {
    let s = passGate(createChildState('rex'), 'k-see-to-5', 'counters', NOW);
    s = passGate(s, 'k-join-to-5', 'counters', NOW);
    s = passGate(s, 'k-forms-to-5', 'counters', NOW);
    expect(isStageOffered(s, 'k-forms-to-10', 'counters')).toBe(false);
    s = passGate(s, 'k-see-6-to-10', 'counters', NOW);
    s = passGate(s, 'k-join-to-10', 'counters', NOW);
    expect(isStageOffered(s, 'k-forms-to-10', 'counters')).toBe(true);
    s = passGate(s, 'k-forms-to-10', 'counters', NOW);
    expect(isStageOffered(s, 'k-forms-teens', 'counters')).toBe(false);
    s = passGate(s, 'k-more-to-10', 'counters', NOW);
    s = passGate(s, 'k-teens', 'counters', NOW);
    expect(isStageOffered(s, 'k-forms-teens', 'counters')).toBe(true);
  });

  it('a try-out reaches every forms skill at its one stage', () => {
    for (const id of FORMS) {
      const s = tryOutState('sparkle', id, 'counters', NOW);
      expect(isStageOffered(s, id, 'counters'), id).toBe(true);
      const steps = planSession(s, 'many-ways', NOW, seededRng(3)).steps.filter((st) => st.type === 'question');
      expect(steps.length, id).toBeGreaterThanOrEqual(12);
    }
  });
});

describe('grade 1 placement of the forms skills', () => {
  it('a new grade 1 child places all three, in Many ways, which is open for the placement', () => {
    const fresh = createChildState('sparkle');
    for (const id of FORMS) expect(fresh.skills[id]!.placement?.status, id).toBe('pending');
    expect(unlockedGames(fresh)).toContain('many-ways');
  });

  it('a counters-only skill keeps its check track on counters; three passed checks master it', () => {
    expect(placementTrackStage(getSkill('k-forms-teens'))).toBe('counters');
    let s = play(createChildState('sparkle'), 'k-forms-teens', 'counters', ok(4), NOW, 'placement').state;
    expect(s.skills['k-forms-teens']!.placement).toMatchObject({ status: 'passed', track: 'checks' });
    for (const day of [21, 23, 27]) s = play(s, 'k-forms-teens', 'counters', ok(DEFAULTS.checkLength), at(2026, 11, day), 'check').state;
    expect(s.skills['k-forms-teens']!.stages.counters!.status).toBe('mastered');
  });
});

describe('grade complete with the forms skills', () => {
  function masterAllBut(state: ChildState, skip: readonly SkillId[]): ChildState {
    let s = state;
    for (const def of skillsForGrade(s.grade)) {
      if (skip.includes(def.id)) continue;
      if (s.skills[def.id]?.placement?.status === 'pending') s = play(s, def.id, 'counters', ok(4), NOW, 'placement').state;
      s = passAllGates(s, def.id, def.stages, NOW);
    }
    for (const day of [21, 23, 27]) {
      const now = at(2026, 11, day);
      for (const c of dueChecks(s, now)) s = play(s, c.skill, c.stage, ok(c.remaining), now, 'check').state;
    }
    return s;
  }
  const LATER = at(2026, 11, 27);

  it('neither grade is complete until the teens are mastered', () => {
    for (const p of ['rex', 'sparkle'] as const) {
      expect(adultSummary(masterAllBut(createChildState(p), ['k-forms-teens']), LATER).gradeComplete, p).toBe(false);
      expect(adultSummary(masterAllBut(createChildState(p), []), LATER).gradeComplete, p).toBe(true);
    }
  });
});

describe('saves from before the forms skills', () => {
  function oldSave(state: ChildState): string {
    const raw = JSON.parse(serialize(state));
    for (const id of FORMS) delete raw.skills[id];
    return JSON.stringify(raw);
  }

  it('the save format is unchanged: no new version', () => {
    expect(JSON.parse(serialize(createChildState('sparkle'))).version).toBe(1);
  });

  it('a kindergarten save past the join within 5 loads, keeps everything, and opens within 5', () => {
    let before = passGate(createChildState('rex'), 'k-see-to-5', 'counters', NOW);
    before = passGate(before, 'k-join-to-5', 'counters', NOW);
    const loaded = deserialize(oldSave(before));
    expect(loaded.skills['k-join-to-5']).toEqual(before.skills['k-join-to-5']);
    expect(loaded.skills['k-forms-to-5']!.stages.counters!.status).toBe('practice');
    expect(loaded.skills['k-forms-to-10']!.stages.counters!.status).toBe('locked');
  });

  it('a grade 1 save places the forms skills and keeps everything else', () => {
    let s = createChildState('sparkle');
    for (const def of skillsForGrade('K')) {
      if (FORMS.includes(def.id)) continue;
      s = play(s, def.id, 'counters', ok(4), NOW, 'placement').state;
    }
    const loaded = deserialize(oldSave(s));
    for (const id of FORMS) expect(loaded.skills[id]!.placement?.status, id).toBe('pending');
    expect(loaded.skills['k-teens']).toEqual(s.skills['k-teens']);
  });

  it('a kindergarten child promoted to grade 1 keeps forms progress and marks known only the untouched ones', () => {
    let rex = passGate(createChildState('rex'), 'k-see-to-5', 'counters', NOW);
    rex = passGate(rex, 'k-join-to-5', 'counters', NOW);
    rex = passGate(rex, 'k-forms-to-5', 'counters', NOW);
    const g1 = setGrade(rex, '1');
    expect(g1.skills['k-forms-to-5']!.placement).toBeNull();
    expect(g1.skills['k-forms-to-10']!.placement).toBeNull();
    expect(g1.marks?.['k-forms-to-10']).toBe('grade');
  });

  it('answers on the forms skills are recorded like any other', () => {
    const s = tryOutState('rex', 'k-forms-to-5', 'counters', NOW);
    const r = recordAnswer(s, { skill: 'k-forms-to-5', stage: 'counters', itemKey: factKey(formsFacts('k-forms-to-5')[0]!), firstTryCorrect: true, kind: 'practice', muted: false, responseMs: 1 }, NOW);
    expect(r.scored).toBe(true);
  });
});
