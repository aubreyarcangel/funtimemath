// @vitest-environment happy-dom
// Rule book (docs/teaching/rules.md), held in this file: R119, R120, R144: an answer waits as long as the child takes ("the flash and the untimed answer").
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildQuestion, createMemoryStorage, deserialize, type QuestionSpec, type Stage, type SubtractMethod } from '../engine';
import { createSilentSpeaker, spokenMsEstimate, utteranceText, type Speaker } from '../voice';
import { CELEBRATION_HOLD_MS, HOLD_PER_PIECE_MS, SHOW_ANSWER_MS } from './rest';
import { addQuestion, click, countersVisible, fakeSpeech, mountApp, padButton, planOf, questionStep, quietSpeech, seeQuestion, sparkleWithMakeTen } from './test-support';

const NOW = new Date(2026, 10, 10, 10).getTime();

type Said = { readonly text: string; readonly at: number };

/** Wraps a speaker so the test sees every line the app asks for, and when. */
function recording(inner: Speaker) {
  const said: Said[] = [];
  const speaker: Speaker = {
    get available() {
      return inner.available;
    },
    say(u) {
      said.push({ text: utteranceText(u), at: Date.now() });
      return inner.say(u);
    },
    stop: () => inner.stop(),
    unlock: () => inner.unlock(),
    hasStarted: () => inner.hasStarted(),
    resume: () => inner.resume(),
  };
  return { speaker, said };
}

/** Each way the voice can behave on a device. */
const VOICES = {
  /** Heard: starts at once and ends after `ms`, with both events. */
  heard: (ms: number) => fakeSpeech(ms).speaker,
  /** No speech engine at all (headless Chromium, or no voice). */
  none: () => createSilentSpeaker(),
  /** An engine that never starts a line (blocked, or never unlocked): the speaker gives up at its start timeout. */
  neverStarts: () => quietSpeech(0, false).speaker,
} as const;

const until = async (cond: () => boolean, limit = 20_000) => {
  for (let t = 0; t < limit; t += 10) {
    if (cond()) return;
    await vi.advanceTimersByTimeAsync(10);
  }
  throw new Error('never happened');
};

const twoFlashes = () => planOf(questionStep(seeQuestion({ count: 3, flashMs: 500 })), questionStep(seeQuestion({ count: 1, flashMs: 500 })));

/** Flash frame, 3 on a five frame: answer both parts right; returns when the celebration has begun. */
async function flashCelebration(speaker: Speaker, reducedMotion = false) {
  const rec = recording(speaker);
  const { root } = mountApp({ speaker: rec.speaker, reducedMotion, plan: twoFlashes });
  click(root.querySelector('.card.rex'));
  await vi.advanceTimersByTimeAsync(5000);
  click(root.querySelector('.tile'));
  for (const value of [3, 2]) {
    await until(() => padButton(root, value) !== null);
    click(padButton(root, value));
  }
  expect(root.querySelector('.celebrate')).not.toBeNull();
  await vi.advanceTimersByTimeAsync(0);
  return { root, ...rec };
}

/** Make-ten mover at the numerals stage (nothing to tap first): answer right; returns when the celebration has begun. */
async function makeTenCelebration(speaker: Speaker, question: QuestionSpec, answer: number) {
  const rec = recording(speaker);
  const storage = createMemoryStorage();
  storage.setItem('funtimemath:profile:sparkle', sparkleWithMakeTen());
  const { root } = mountApp({ storage, speaker: rec.speaker, plan: () => ({ game: 'make-ten-mover', steps: [questionStep(question), questionStep(question)] }) });
  click(root.querySelector('.card.sparkle'));
  await vi.advanceTimersByTimeAsync(3000);
  click(root.querySelector('.tile[data-game="make-ten-mover"]'));
  await until(() => padButton(root, answer) !== null);
  click(padButton(root, answer));
  expect(root.querySelector('.celebrate')).not.toBeNull();
  await vi.advanceTimersByTimeAsync(0);
  return { root, ...rec };
}

/** How long the line said at `from` stays before the next screen's first line (a different text) is said. */
async function stays(said: Said[], from: number): Promise<{ line: string; ms: number }> {
  const line = said[from]!;
  await until(() => said.slice(from + 1).some((s) => s.text !== line.text), 30_000);
  return { line: line.text, ms: said.slice(from + 1).find((s) => s.text !== line.text)!.at - line.at };
}

const celebrated = async (c: { said: Said[] }) => stays(c.said, c.said.length - 1);

/** The rule: the line's real end or its estimated length, whichever is later, then the hold. There is no other minimum. */
const expected = (line: string, spokenMs: number, hold: number) => Math.max(spokenMs, spokenMsEstimate(line)) + hold;

const sub = (total: number, take: number, method: SubtractMethod, stage: Stage): QuestionSpec =>
  buildQuestion({ skill: (({ 'take-to-ten': 'g1-subtract-across-10', 'take-from-ten': 'g1-subtract-from-ten', 'missing-part': 'g1-subtract-missing-part' }) as const)[method], stage, fact: { kind: 'subtract', total, take, method }, flashMs: 3000 });

describe('how long a celebration stays (issue #33)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('a one-fact celebration heard: its line, then the hold (Flash frame)', async () => {
    const { ms, line } = await celebrated(await flashCelebration(VOICES.heard(300)));
    expect(line).toBe('3 and 2 make 5.');
    // 15 characters: estimated 1350 ms; the voice took 300 ms; then the 600 ms hold.
    expect(ms).toBe(expected(line, 300, CELEBRATION_HOLD_MS));
    expect(ms).toBe(1950);
  });

  it('a long line heard: to its end, then the hold', async () => {
    const { ms, line } = await celebrated(await flashCelebration(VOICES.heard(2600)));
    expect(ms).toBe(expected(line, 2600, CELEBRATION_HOLD_MS));
    expect(ms).toBe(3200);
  });

  it('a line not heard (no speech at all) stays as long as it would take to say, then the hold', async () => {
    const { ms, line } = await celebrated(await flashCelebration(VOICES.none()));
    expect(ms).toBe(spokenMsEstimate(line) + CELEBRATION_HOLD_MS);
  });

  it('speech that never starts: the speaker gives up at its 4 s start timeout, then the hold', async () => {
    const { ms } = await celebrated(await flashCelebration(VOICES.neverStarts()));
    expect(ms).toBe(4000 + CELEBRATION_HOLD_MS);
  });

  it('Make-ten mover adding: sound off stays as long as sound on, and both keep the work up for the hold after the line', async () => {
    const q = addQuestion(8, 6, 'numerals');
    const on = await celebrated(await makeTenCelebration(VOICES.heard(4400), q, 14));
    expect(on.line).toBe('8 plus 2 is 10. Then 10 plus 4 is 14. 8 plus 6 is 14.');
    // The bond and two steps: three pieces of maths, so the hold is 600 + 2 × 700 ms.
    const hold = CELEBRATION_HOLD_MS + 2 * HOLD_PER_PIECE_MS;
    expect(on.ms).toBe(expected(on.line, 4400, hold));
    const off = await celebrated(await makeTenCelebration(VOICES.none(), q, 14));
    expect(off.ms).toBe(spokenMsEstimate(off.line) + hold);
    expect(Math.abs(off.ms - on.ms)).toBeLessThan(100);
  });

  it('Make-ten mover subtracting (12 − 6 by taking to ten): a short line, but the bond, two steps and the fact on screen get the longest hold', async () => {
    const q = sub(12, 6, 'take-to-ten', 'numerals');
    const on = await celebrated(await makeTenCelebration(VOICES.heard(1600), q, 6));
    expect(on.line).toBe('12 take away 6 is 6.');
    const hold = CELEBRATION_HOLD_MS + 3 * HOLD_PER_PIECE_MS;
    expect(on.ms).toBe(expected(on.line, 1600, hold));
    expect(on.ms).toBe(4500);
    const off = await celebrated(await makeTenCelebration(VOICES.none(), q, 6));
    expect(off.ms).toBe(4500);
  });

  it('a voice that speaks but never reports starting or ending (iPad Safari): the line is not cut, and the card stays until it has finished, then the hold', async () => {
    const quiet = quietSpeech(5000);
    const c = await makeTenCelebration(quiet.speaker, addQuestion(8, 6, 'numerals'), 14);
    const { ms, line } = await celebrated(c);
    const hold = CELEBRATION_HOLD_MS + 2 * HOLD_PER_PIECE_MS;
    expect(ms).toBeGreaterThanOrEqual(5000 + hold);
    expect(ms).toBeLessThan(5000 + hold + 300); // the engine is looked at every 250 ms
    expect(quiet.log.find((l) => l.text === line)!.outcome).toBe('ended');
  });

  it('a tap on the speaker button during the celebration says the line again and neither cuts the screen short nor doubles the wait', async () => {
    const c = await flashCelebration(VOICES.heard(2000));
    const from = c.said.length - 1;
    await vi.advanceTimersByTimeAsync(1000);
    click(c.root.querySelector('.repeat'));
    const { ms, line } = await stays(c.said, from);
    expect(c.said[from + 1]!.text).toBe(line); // the repeat
    // The repeat starts at 1000 ms and is heard for 2000 ms; then the one hold.
    expect(ms).toBe(1000 + 2000 + CELEBRATION_HOLD_MS);
  });

  it('a tap on the speaker button after the line has ended (in the hold) is waited for too: the repeat is not cut off', async () => {
    const speech = fakeSpeech(300);
    const c = await flashCelebration(speech.speaker);
    const from = c.said.length - 1;
    // The line ends at 300 ms; its estimate (1350 ms) and hold (600 ms) would end the screen at 1950 ms.
    await vi.advanceTimersByTimeAsync(1600);
    click(c.root.querySelector('.repeat'));
    const { ms, line } = await stays(c.said, from);
    // The repeat starts at 1600 ms: its estimated length, then the hold.
    expect(ms).toBe(1600 + spokenMsEstimate(line) + CELEBRATION_HOLD_MS);
    expect(speech.log.filter((l) => l.text === line).map((l) => l.outcome)).toEqual(['ended', 'ended']);
  });

  it('every tap on the speaker button is waited for, so many taps keep the card up as long as the child keeps asking', async () => {
    const c = await flashCelebration(VOICES.heard(300));
    const from = c.said.length - 1;
    for (let i = 0; i < 5; i++) {
      await vi.advanceTimersByTimeAsync(1000);
      click(c.root.querySelector('.repeat'));
    }
    const { ms, line } = await stays(c.said, from);
    expect(ms).toBe(5000 + spokenMsEstimate(line) + CELEBRATION_HOLD_MS);
  });

  it('leaving the session mid-celebration leaves nothing behind: no late next(), so no next question and no finished session', async () => {
    // The celebration of the session's last question: a late next() would finish the session (an egg).
    const rec = recording(VOICES.heard(300));
    const storage = createMemoryStorage();
    const { root } = mountApp({ storage, speaker: rec.speaker, plan: () => planOf(questionStep(seeQuestion({ count: 3, flashMs: 500 }))) });
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(5000);
    click(root.querySelector('.tile'));
    for (const value of [3, 2]) {
      await until(() => padButton(root, value) !== null);
      click(padButton(root, value));
    }
    expect(root.querySelector('.celebrate')).not.toBeNull();
    await vi.advanceTimersByTimeAsync(500);
    click(root.querySelector('[aria-label="Back to the games"]'));
    const after = rec.said.length;
    await vi.advanceTimersByTimeAsync(30_000);
    expect(root.querySelector('.session')).toBeNull();
    expect(root.querySelector('.rest')).toBeNull();
    expect(rec.said.slice(after).map((s) => s.text)).not.toContain('Look!');
    expect(deserialize(storage.getItem('funtimemath:profile:rex')!).sessionsFinished).toBe(0);
    expect(JSON.parse(storage.getItem('funtimemath:collection:rex') ?? '{"hatchlings":[]}').hatchlings).toHaveLength(0);
  });

  it('with reduced motion the celebration stays just as long: a still card still needs reading', async () => {
    expect((await celebrated(await flashCelebration(VOICES.heard(300), true))).ms).toBe(1950);
  });
});

describe('unchanged by issue #33: the flash and the untimed answer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('a 500 ms flash still shows its counters for 500 ms, and the answer still waits as long as the child takes', async () => {
    const { root } = mountApp({ lineMs: 300, plan: twoFlashes });
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(5000);
    click(root.querySelector('.tile'));
    for (let t = 0; t < 10_000 && !countersVisible(root); t++) await vi.advanceTimersByTimeAsync(1);
    let shown = 0;
    while (countersVisible(root)) {
      await vi.advanceTimersByTimeAsync(1);
      shown++;
    }
    // Timed from the paint (two animation frames), so within a frame or two of 500 ms.
    expect(shown).toBeGreaterThanOrEqual(500);
    expect(shown).toBeLessThan(560);
    await vi.advanceTimersByTimeAsync(120_000);
    expect(padButton(root, 3)).not.toBeNull();
    expect(root.querySelector('.celebrate')).toBeNull();
    click(padButton(root, 3));
    await until(() => padButton(root, 2) !== null);
    await vi.advanceTimersByTimeAsync(120_000);
    click(padButton(root, 2));
    expect(root.querySelector('.celebrate')).not.toBeNull();
  });
});

describe('how long a shown answer stays after a second miss (issue #33)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  /** 3 on a five frame, wrong then wrong again on "how many": the answer is shown, then the question goes on. */
  async function shownAnswer(speaker: Speaker) {
    const rec = recording(speaker);
    const { root } = mountApp({ speaker: rec.speaker, plan: () => planOf(questionStep(seeQuestion({ count: 3, flashMs: 500 }))) });
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(5000);
    click(root.querySelector('.tile'));
    for (const value of [1, 2]) {
      await until(() => padButton(root, value) !== null);
      await vi.advanceTimersByTimeAsync(1000); // past the pad guard
      click(padButton(root, value));
    }
    await vi.advanceTimersByTimeAsync(0);
    return stays(rec.said, rec.said.length - 1);
  }

  it('heard: its line, then SHOW_ANSWER_MS, as before', async () => {
    const { ms, line } = await shownAnswer(VOICES.heard(2000));
    expect(line).toBe("It's 3.");
    expect(ms).toBe(Math.max(2000, spokenMsEstimate(line)) + SHOW_ANSWER_MS);
  });

  it('not heard: as long as the line would take to say, then SHOW_ANSWER_MS', async () => {
    const { ms, line } = await shownAnswer(VOICES.none());
    expect(ms).toBe(spokenMsEstimate(line) + SHOW_ANSWER_MS);
  });

  it('Make-ten mover, 12 − 6 by taking to ten, wrong twice: the answer with the bond and two steps holds 700 ms longer for each piece beyond the first', async () => {
    for (const [voice, spokenMs] of [
      [VOICES.heard(400), 400],
      [VOICES.none(), 0],
    ] as const) {
      const rec = recording(voice);
      const storage = createMemoryStorage();
      storage.setItem('funtimemath:profile:sparkle', sparkleWithMakeTen());
      const q = sub(12, 6, 'take-to-ten', 'numerals');
      const { root } = mountApp({ storage, speaker: rec.speaker, plan: () => ({ game: 'make-ten-mover', steps: [questionStep(q), questionStep(q)] }) });
      click(root.querySelector('.card.sparkle'));
      await vi.advanceTimersByTimeAsync(3000);
      click(root.querySelector('.tile[data-game="make-ten-mover"]'));
      for (const value of [1, 2]) {
        await until(() => padButton(root, value) !== null);
        await vi.advanceTimersByTimeAsync(1000); // past the pad guard
        click(padButton(root, value));
      }
      await vi.advanceTimersByTimeAsync(0);
      const { ms, line } = await stays(rec.said, rec.said.length - 1);
      expect(line).toBe("It's 6. 6 and 6 make 12.");
      // The equation, and in the picture the bond and two steps: four pieces.
      expect(ms).toBe(Math.max(spokenMs, spokenMsEstimate(line)) + SHOW_ANSWER_MS + 3 * HOLD_PER_PIECE_MS);
    }
  });
});

describe('app flow', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('a session that finishes at once still moves the skill model on', async () => {
    const storage = createMemoryStorage();
    const { root } = mountApp({ storage, plan: () => planOf() });
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(2000);
    click(root.querySelector('.tile'));
    await vi.advanceTimersByTimeAsync(20_000);
    click(root.querySelector('.rest-actions .big-btn'));
    await vi.advanceTimersByTimeAsync(20_000);
    expect(deserialize(storage.getItem('funtimemath:profile:rex')!).sessionsFinished).toBe(2);
    expect(JSON.parse(storage.getItem('funtimemath:collection:rex')!).hatchlings).toHaveLength(2);
  });
});
