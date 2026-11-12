import { describe, expect, it } from 'vitest';
import { createChildState, seededRng, unlockedGames, type ChildState, type GameId, type ProfileId, type QuestionSpec, type Rng, type SkillId, type Stage } from '../engine';
import * as bond from '../games/bond-builder/present';
import { canPresent, padFor, present } from '../games/flash-frame/present';
import type { RunnerEvent } from '../session';
import { advancePlay, beginPlay, type Play } from './play';

const DAY0 = new Date(2026, 10, 2, 9).getTime();
const HOUR = 3_600_000;

/** A simulated child: right with probability `accuracy`, fixes right with probability `fix`. */
function childEvent(play: Play, rng: Rng, now: number, accuracy: number, fix: number): RunnerEvent {
  const { phase, step } = play.runner;
  switch (phase.kind) {
    case 'present':
      return { type: 'presented', now };
    case 'ready':
      return { type: 'show' };
    case 'flash':
      return { type: 'flashEnded', now };
    case 'answer': {
      if (step?.type !== 'question') throw new Error('answer phase without a question');
      const q = step.question;
      const right = q.expected[phase.part]!;
      const pad = play.game === 'bond-builder' ? bond.padFor(q) : padFor(q, phase.part);
      if (rng() < (phase.helped ? fix : accuracy)) return { type: 'tap', value: right, now };
      const max = typeof pad === 'string' ? 99 : pad.max; // the tens and ones pad goes to 99
      const wrong = right === max ? right - 1 : right + 1;
      return { type: 'tap', value: wrong, now };
    }
    default:
      return { type: 'next', now };
  }
}

function playSession(child: ChildState, now: number, rng: Rng, accuracy = 0.88, onState?: (p: Play) => void, game: GameId = 'flash-frame') {
  const saves: ChildState[] = [];
  const deps = { save: (s: ChildState) => void saves.push(s) };
  let play = beginPlay(child, game, now, rng, deps);
  for (let i = 0; i < 500 && !play.finished; i++) {
    onState?.(play);
    play = advancePlay(play, childEvent(play, rng, now + i * 1000, accuracy, 0.7), now + i * 1000, deps);
  }
  if (!play.finished) throw new Error('session did not finish');
  return { play, saves };
}

describe('playing a session', () => {
  it('records every scored answer, saving after each, then finishes the session and saves', () => {
    const { play, saves } = playSession(createChildState('rex'), DAY0, seededRng(1));
    const scored = play.runner.plan.steps.filter((s) => s.type === 'question' && s.meta.scored).length;
    expect(play.answers).toBe(scored);
    expect(saves).toHaveLength(scored + 1);
    expect(saves.at(-1)).toBe(play.child);
    expect(play.child.sessionsFinished).toBe(1);
    expect(play.events.filter((e) => e.type === 'sessionFinished')).toHaveLength(1);
  });

  it('hands reward events over the moment the engine returns them', () => {
    const handed: string[] = [];
    const deps = { save: () => {}, reward: (events: readonly { type: string }[]) => void handed.push(...events.map((e) => e.type)) };
    const rng = seededRng(5);
    let play = beginPlay(createChildState('rex'), 'flash-frame', DAY0, rng, deps);
    for (let i = 0; i < 500 && !play.finished; i++) {
      play = advancePlay(play, childEvent(play, rng, DAY0, 0.9, 0.7), DAY0, deps);
      // Nothing is held back until the end of the session.
      expect(handed).toEqual(play.events.map((e) => e.type));
    }
    expect(handed).toEqual(['sessionFinished']);
  });

  it('hands rewards over before saving the skill model, so a failed save can only keep a creature, never lose one', () => {
    const order: string[] = [];
    const deps = { save: () => void order.push('save'), reward: () => void order.push('reward') };
    const rng = seededRng(6);
    let play = beginPlay(createChildState('rex'), 'flash-frame', DAY0, rng, deps);
    for (let i = 0; i < 500 && !play.finished; i++) play = advancePlay(play, childEvent(play, rng, DAY0, 0.9, 0.7), DAY0, deps);
    expect(order.slice(-2)).toEqual(['reward', 'save']);
  });

  it('keeps playing when saving throws', () => {
    const deps = {
      save: () => {
        throw new Error('QuotaExceededError');
      },
    };
    const rng = seededRng(2);
    let play = beginPlay(createChildState('rex'), 'flash-frame', DAY0, rng, deps);
    for (let i = 0; i < 500 && !play.finished; i++) play = advancePlay(play, childEvent(play, rng, DAY0, 0.9, 0.7), DAY0, deps);
    expect(play.finished).toBe(true);
    expect(play.child.sessionsFinished).toBe(1);
  });
});

describe('Flash frame can present every question the engine plans for it', () => {
  for (const profile of ['rex', 'sparkle'] as ProfileId[]) {
    it(`${profile}: many seeded sessions through simulated play`, () => {
      const seen = { frames: new Set<string>(), stages: new Set<string>(), parts: new Set<number>(), kinds: new Set<string>() };
      let child = createChildState(profile);
      let mastered = 0;
      const rng = seededRng(profile === 'rex' ? 101 : 202);
      for (let session = 0; session < 90; session++) {
        const now = DAY0 + session * 12 * HOUR;
        const { play } = playSession(child, now, rng, 0.9, (p) => {
          const st = p.runner.step;
          if (st?.type === 'question') {
            expect(canPresent(st.question), `${st.question.skill}/${st.question.stage} ${st.question.itemKey}`).toBe(true);
            seen.frames.add(String(st.question.frame));
            seen.stages.add(st.question.stage);
            seen.parts.add(st.question.expected.length);
            seen.kinds.add(st.meta.kind);
          }
          // Every state renders without an unhandled shape.
          present(p.runner);
        });
        mastered += play.events.filter((e) => e.type === 'skillMastered').length;
        child = play.child;
      }
      expect([...seen.frames].sort()).toEqual(['five-frame', 'frames-to-100', 'null', 'ten-frame', 'two-ten-frames']);
      expect([...seen.stages].sort()).toEqual(['blank', 'counters', 'fast', 'missing', 'numerals']);
      expect([...seen.parts].sort()).toEqual([1, 2]);
      expect(seen.kinds.has('practice') && seen.kinds.has('check')).toBe(true);
      if (profile === 'sparkle') expect(seen.kinds.has('placement')).toBe(true);
      expect(mastered).toBeGreaterThan(0);
    });
  }
});

describe('Bond builder can present every question the engine plans for it', () => {
  const STAGES: Record<string, readonly Stage[]> = {
    'k-join-to-5': ['blank', 'counters', 'missing', 'numerals'],
    'k-join-to-10': ['blank', 'counters', 'missing', 'numerals'],
    'k-split-to-5': ['blank', 'counters', 'fast', 'missing', 'numerals'],
    'k-split-to-10': ['blank', 'counters', 'missing', 'numerals'],
    'g1-pairs-to-10': ['blank', 'counters', 'fast', 'missing', 'numerals'],
  };
  for (const profile of ['rex', 'sparkle'] as ProfileId[]) {
    it(`${profile}: many seeded sessions through simulated play`, () => {
      const stages = new Map<SkillId, Set<Stage>>();
      const kinds = new Set<string>();
      const zero = { part: 0, rest: 0 };
      let bondSessions = 0;
      let child = createChildState(profile);
      const rng = seededRng(profile === 'rex' ? 303 : 404);
      const onState = (p: Play) => {
        const st = p.runner.step;
        if (st?.type === 'question') {
          const q: QuestionSpec = st.question;
          expect(bond.canPresent(q), `${q.skill}/${q.stage} ${q.itemKey}`).toBe(true);
          if (!stages.has(q.skill)) stages.set(q.skill, new Set());
          stages.get(q.skill)!.add(q.stage);
          kinds.add(st.meta.kind);
          if (q.fact.kind === 'bond' && q.fact.part === 0) zero.part++;
          if (q.fact.kind === 'bond' && q.fact.part === q.fact.total) zero.rest++;
          // The tap to split comes exactly on a missing part's counters stage (a join hides nothing: no tap).
          expect(bond.presentSteps(q).length > 0, q.stage).toBe(q.stage === 'counters' && q.fact.kind === 'bond');
        }
        // Every state renders without an unhandled shape.
        bond.present(p.runner);
      };
      for (let session = 0; session < 160; session++) {
        const now = DAY0 + session * 12 * HOUR;
        // Bond builder whenever it is open, with a Flash frame session every third time.
        const game: GameId = unlockedGames(child).includes('bond-builder') && session % 3 !== 0 ? 'bond-builder' : 'flash-frame';
        if (game === 'bond-builder') bondSessions++;
        const { play } = playSession(child, now, rng, 0.9, game === 'bond-builder' ? onState : undefined, game);
        child = play.child;
      }
      expect(bondSessions).toBeGreaterThan(50);
      const expected = profile === 'rex' ? ['k-join-to-5', 'k-split-to-5', 'k-join-to-10', 'k-split-to-10'] : ['k-join-to-5', 'k-split-to-5', 'k-join-to-10', 'k-split-to-10', 'g1-pairs-to-10'];
      expect([...stages.keys()].sort()).toEqual([...expected].sort());
      for (const skill of expected) {
        expect([...stages.get(skill as SkillId)!].sort(), skill).toEqual(STAGES[skill]);
      }
      expect(kinds.has('practice') && kinds.has('check'), [...kinds].join()).toBe(true);
      if (profile === 'sparkle') {
        expect(kinds.has('placement')).toBe(true);
        expect(zero.part).toBeGreaterThan(0);
        expect(zero.rest).toBeGreaterThan(0);
      }
    });
  }
});
