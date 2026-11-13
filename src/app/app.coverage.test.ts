// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createChildState, createMemoryStorage, deserialize, type AnswerKind, type QuestionSpec } from '../engine';
import { blankQuestion, click, mountApp, padButton, planOf, questionStep, seeQuestion } from './test-support';

const NOW = new Date(2026, 10, 10, 10).getTime();

const QUESTIONS: Record<string, QuestionSpec> = {
  counters: seeQuestion({ count: 3, flashMs: 1500 }),
  fast: seeQuestion({ count: 4, stage: 'fast', flashMs: 500 }),
  blank: blankQuestion(2),
  numerals: seeQuestion({ count: 2, stage: 'numerals', frame: null, showCounters: false, flashMs: null, equation: 'numerals', expected: [3] }),
  missing: seeQuestion({ count: 2, stage: 'missing', frame: null, showCounters: false, flashMs: null, equation: 'missing-part', expected: [3] }),
  teen: {
    ...seeQuestion({ count: 4, flashMs: 2000 }),
    skill: 'k-teens',
    itemKey: 'teen:10+4',
    fact: { kind: 'teen', ones: 4 },
    frame: 'two-ten-frames',
    expected: [14],
  },
};

/** Everything the child could see or hear up to (not including) the first answer, tick by tick. */
async function traceBeforeAnswer(question: QuestionSpec, kind: AnswerKind): Promise<string[]> {
  const { root, speech } = mountApp({ lineMs: 400, plan: () => planOf(questionStep(question, kind)) });
  click(root.querySelector('.card.rex'));
  await vi.advanceTimersByTimeAsync(3000);
  const spokenBefore = speech.log.length;
  click(root.querySelector('.tile'));
  const trace: string[] = [];
  for (let t = 0; t < 6000; t += 20) {
    const frame = `${root.innerHTML}\n${speech.log
      .slice(spokenBefore)
      .map((l) => `${l.text}:${l.outcome}`)
      .join('|')}`;
    if (trace.at(-1) !== frame) trace.push(frame);
    await vi.advanceTimersByTimeAsync(20);
  }
  return trace;
}

describe('in the running app', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  describe('a delayed check (or placement) looks and sounds exactly like practice until the answer', () => {
    for (const [name, q] of Object.entries(QUESTIONS)) {
      it(name, async () => {
        const practice = await traceBeforeAnswer(q, 'practice');
        expect(practice.length).toBeGreaterThan(1);
        expect(practice.at(-1)).toContain('num-btn');
        expect(await traceBeforeAnswer(q, 'check')).toEqual(practice);
        expect(await traceBeforeAnswer(q, 'placement')).toEqual(practice);
      });
    }
  });

  it('Sparkle plays her placement sets through the app', async () => {
    const storage = createMemoryStorage();
    const { root } = mountApp({ storage });
    click(root.querySelector('.card.sparkle'));
    await vi.advanceTimersByTimeAsync(3000);
    expect(root.querySelector('.tile')?.getAttribute('data-game')).toBe('flash-frame');
    click(root.querySelector('.tile'));
    for (let i = 0; i < 600 && !root.querySelector('.rest'); i++) {
      await vi.advanceTimersByTimeAsync(250);
      const pad = root.querySelector('.num-btn');
      if (pad) click(pad);
      const go = root.querySelector('.continue');
      if (go) click(go);
    }
    expect(root.querySelector('.rest')).not.toBeNull();
    const saved = deserialize(storage.getItem('funtimemath:profile:sparkle')!);
    const placed = Object.values(saved.skills).filter((s) => s.placement && (s.placement.status !== 'pending' || s.placement.results.length > 0));
    expect(placed.length).toBeGreaterThanOrEqual(3);
    expect(saved.sessionsFinished).toBe(1);
  });

  it('a warm-up is played, helped, and never recorded', async () => {
    const storage = createMemoryStorage();
    const warm = seeQuestion({ count: 3, flashMs: 500 });
    const { root } = mountApp({ storage, plan: () => planOf(questionStep(warm, 'warmup')) });
    click(root.querySelector('.card.sparkle'));
    await vi.advanceTimersByTimeAsync(3000);
    click(root.querySelector('.tile'));
    for (let i = 0; i < 100 && !padButton(root, 0); i++) await vi.advanceTimersByTimeAsync(20);
    click(padButton(root, 0));
    // Helped: the counters come back for the fix, and nothing was saved for the answer.
    expect(root.querySelector('[data-counters]')?.getAttribute('visibility')).toBe('visible');
    expect(storage.getItem('funtimemath:profile:sparkle')).toBeNull();
    click(padButton(root, 3));
    click(padButton(root, 2));
    expect(storage.getItem('funtimemath:profile:sparkle')).toBeNull();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(root.querySelector('.rest')).not.toBeNull();
    const saved = deserialize(storage.getItem('funtimemath:profile:sparkle')!);
    expect(saved.skills).toEqual(createChildState('sparkle').skills);
    expect(saved.sessionsFinished).toBe(1);
  });

  it('a corrupt save is quarantined, and the child plays from a fresh skill model', async () => {
    const storage = createMemoryStorage();
    storage.setItem('funtimemath:profile:rex', '{not json');
    const { root } = mountApp({ storage, plan: () => planOf() });
    click(root.querySelector('.card.rex'));
    expect(root.querySelector('.hub')).not.toBeNull();
    expect(storage.getItem('funtimemath:profile:rex.corrupt.1')).toBe('{not json');
    click(root.querySelector('.tile'));
    await vi.advanceTimersByTimeAsync(20_000);
    expect(deserialize(storage.getItem('funtimemath:profile:rex')!).sessionsFinished).toBe(1);
  });
});
