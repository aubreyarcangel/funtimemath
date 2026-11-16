// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createChildState, createMemoryStorage, deserialize, serialize } from '../engine';
import { blankQuestion, click, countersVisible, mountApp, padButton, passCounters, planOf, questionStep, quietSpeech, seeQuestion, setHidden } from './test-support';

const NOW = new Date(2026, 10, 10, 10).getTime();

/** Rex with k-see-to-5 counters through the gate, so the blank stage is offered and scored. */
function rexWithBlank() {
  const storage = createMemoryStorage();
  storage.setItem('funtimemath:profile:rex', serialize(passCounters(createChildState('rex'), 'k-see-to-5', NOW)));
  return storage;
}
const blankScored = (storage: ReturnType<typeof createMemoryStorage>) =>
  deserialize(storage.getItem('funtimemath:profile:rex')!).skills['k-see-to-5']!.stages.blank!.scoredAnswers;

describe('speech and the voice gate in the app', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    vi.useRealTimers();
    setHidden(false);
  });

  it('greets the child, then says the hub prompt, without cutting the greeting off', async () => {
    const { root, speech } = mountApp();
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(2000);
    const lines = speech.log.filter((l) => l.text !== '');
    expect(lines.map((l) => l.text)).toEqual(['Hi Rex! Pick a game!']);
    expect(lines.map((l) => l.outcome)).toEqual(['ended']);
  });

  it('does not spend the unlock on pointerdown, which iOS does not count as activation', () => {
    const { root, speech } = mountApp();
    root.querySelector('.card.rex')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(speech.log).toEqual([]);
    root.querySelector('.card.rex')!.dispatchEvent(new Event('pointerup', { bubbles: true }));
    expect(speech.log[0]?.text).toBe('');
  });

  it('unlocks speech on a plain click, not only on pointerdown', () => {
    const { root, speech } = mountApp();
    click(root.querySelector('.card.rex'));
    expect(speech.log[0]?.text).toBe('');
  });

  it('a repeat tapped mid-prompt does not mute the question: a blank-stage answer is still scored', async () => {
    const storage = rexWithBlank();
    const { root, speech } = mountApp({ storage, lineMs: 1500, plan: () => planOf(questionStep(blankQuestion(2))) });
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(2000);
    click(root.querySelector('.tile'));
    await vi.advanceTimersByTimeAsync(200);
    click(root.querySelector('.repeat'));
    await vi.advanceTimersByTimeAsync(2000);
    expect(speech.log.filter((l) => l.text.startsWith('Picture 2')).map((l) => l.outcome)).toEqual(['cancelled', 'ended']);
    click(padButton(root, 3));
    await vi.advanceTimersByTimeAsync(100);
    expect(blankScored(storage)).toBe(1);
  });

  it('the app’s own stop when the page is hidden does not mute the question', async () => {
    const storage = rexWithBlank();
    const { root } = mountApp({ storage, lineMs: 1500, plan: () => planOf(questionStep(blankQuestion(2))) });
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(2000);
    click(root.querySelector('.tile'));
    await vi.advanceTimersByTimeAsync(200);
    setHidden(true);
    await vi.advanceTimersByTimeAsync(5000);
    setHidden(false);
    await vi.advanceTimersByTimeAsync(2000);
    click(padButton(root, 3));
    await vi.advanceTimersByTimeAsync(100);
    expect(blankScored(storage)).toBe(1);
  });

  // Deliberate change, 2026-11-12 (issue #33; docs/app.md Interpretation 52): a voice that is speaking
  // but sends no events was called unheard, so its prompt was muted and a blank-stage answer was not
  // scored. Now the engine's own `speaking` counts as heard, and the answer is scored.
  for (const [voice, speaks, scored] of [
    ['speaks with no events (as iPad Safari may)', true, 1],
    ['never speaks (blocked, or never unlocked)', false, 0],
  ] as const) {
    it(`a blank-stage prompt said by a voice that ${voice}: the answer is ${scored ? '' : 'not '}scored`, async () => {
      const storage = rexWithBlank();
      const quiet = quietSpeech(1500, speaks);
      const { root } = mountApp({ storage, speaker: quiet.speaker, plan: () => planOf(questionStep(blankQuestion(2))) });
      click(root.querySelector('.card.rex'));
      await vi.advanceTimersByTimeAsync(2000);
      click(root.querySelector('.tile'));
      await vi.advanceTimersByTimeAsync(6000); // past the 4 s start timeout and the prompt's estimated length
      expect(quiet.texts()).toContain('Picture 2 counters. How many more make 5?');
      click(padButton(root, 3));
      await vi.advanceTimersByTimeAsync(100);
      expect(blankScored(storage)).toBe(scored);
    });
  }

  it('a prompt that genuinely fails is muted: the blank-stage answer is not scored', async () => {
    const storage = rexWithBlank();
    const { root, speech } = mountApp({ storage, lineMs: 1500, plan: () => planOf(questionStep(blankQuestion(2))) });
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(2000);
    speech.setFailing(true);
    click(root.querySelector('.tile'));
    await vi.advanceTimersByTimeAsync(500);
    click(padButton(root, 3));
    await vi.advanceTimersByTimeAsync(100);
    expect(blankScored(storage)).toBe(0);
  });

  it('a repeat tapped during "Look!" delays the flash until the repeated "Look!" has finished', async () => {
    const { root, speech } = mountApp({ lineMs: 1000, plan: () => planOf(questionStep(seeQuestion({ count: 3, flashMs: 3000 }))) });
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(2000);
    click(root.querySelector('.tile'));
    await vi.advanceTimersByTimeAsync(300);
    click(root.querySelector('.repeat'));
    for (let t = 0; t < 900; t += 20) {
      await vi.advanceTimersByTimeAsync(20);
      expect(countersVisible(root), `${t} ms after the repeat`).toBe(false);
    }
    await vi.advanceTimersByTimeAsync(300);
    expect(countersVisible(root)).toBe(true);
    expect(speech.log.filter((l) => l.text === 'Look!').map((l) => l.outcome)).toEqual(['cancelled', 'ended']);
  });

  it('a repeat that fails after the prompt was heard does not mute the question', async () => {
    const storage = rexWithBlank();
    const { root, speech } = mountApp({ storage, lineMs: 500, plan: () => planOf(questionStep(blankQuestion(2))) });
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(2000);
    click(root.querySelector('.tile'));
    await vi.advanceTimersByTimeAsync(1000);
    expect(speech.log.at(-1)).toMatchObject({ text: 'Picture 2 counters. How many more make 5?', outcome: 'ended' });
    speech.setFailing(true);
    click(root.querySelector('.repeat'));
    await vi.advanceTimersByTimeAsync(100);
    click(padButton(root, 3));
    await vi.advanceTimersByTimeAsync(100);
    expect(blankScored(storage)).toBe(1);
  });

  it('a hub greeting cut off by hiding the page is said again, once, on return', async () => {
    const { root, speech } = mountApp({ lineMs: 1000 });
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(300);
    setHidden(true);
    await vi.advanceTimersByTimeAsync(2000);
    setHidden(false);
    await vi.advanceTimersByTimeAsync(3000);
    expect(speech.log.filter((l) => l.text !== '').map((l) => `${l.text}:${l.outcome}`)).toEqual([
      'Hi Rex! Pick a game!:cancelled',
      'Hi Rex! Pick a game!:ended',
    ]);
  });

  it('the ask-a-grown-up line is said again on return too', async () => {
    const storage = createMemoryStorage();
    storage.setItem('funtimemath:profile:rex', JSON.stringify({ ...JSON.parse(serialize(createChildState('rex'))), version: 99 }));
    const { root, speech } = mountApp({ storage, lineMs: 1000 });
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(300);
    setHidden(true);
    await vi.advanceTimersByTimeAsync(2000);
    setHidden(false);
    await vi.advanceTimersByTimeAsync(3000);
    expect(speech.log.filter((l) => l.text !== '').map((l) => l.outcome)).toEqual(['cancelled', 'ended']);
  });

  it('a rest-card line cut off by hiding is said again on return, and the card carries on', async () => {
    const { root, speech } = mountApp({ lineMs: 1000, plan: () => planOf() });
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(2000);
    const before = speech.log.length;
    click(root.querySelector('.tile'));
    await vi.advanceTimersByTimeAsync(300);
    setHidden(true);
    await vi.advanceTimersByTimeAsync(3000);
    setHidden(false);
    await vi.advanceTimersByTimeAsync(12_000);
    const rest = speech.log.slice(before).map((l) => `${l.text.split('!')[0]}:${l.outcome}`);
    // The hatchling's line, the constellation's (no flight here: Interpretation 65), the off-screen prompt.
    expect(rest).toEqual(['You finished:cancelled', 'You finished:ended', expect.stringMatching(/:ended$/), 'Your stars made a crown:ended', expect.stringMatching(/:ended$/)]);
    expect(root.querySelector('.rest-actions.hidden')).toBeNull();
  });

  it('keeps trying to unlock on each tap until speech has actually started, then stops', async () => {
    const { root, speech } = mountApp({ lineMs: 300 });
    const unlocks = () => speech.log.filter((l) => l.text === '').length;
    speech.setFailing(true); // nothing starts yet, as before iOS lets speech through
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(1000);
    click(root.querySelector('.repeat'));
    await vi.advanceTimersByTimeAsync(1000);
    expect(unlocks()).toBe(2);
    speech.setFailing(false);
    click(root.querySelector('.repeat'));
    await vi.advanceTimersByTimeAsync(1000);
    expect(unlocks()).toBe(3);
    click(root.querySelector('.repeat'));
    await vi.advanceTimersByTimeAsync(1000);
    expect(unlocks()).toBe(3);
  });
});
