// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createChildState, createMemoryStorage, deserialize, serialize } from '../engine';
import { blankQuestion, click, countersVisible, mountApp, padButton, passCounters, planOf, qstep, seeQuestion, setHidden } from './test-support';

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

  it('unlocks speech on a plain click, not only on pointerdown', () => {
    const { root, speech } = mountApp();
    click(root.querySelector('.card.rex'));
    expect(speech.log[0]?.text).toBe('');
  });

  it('a repeat tapped mid-prompt does not mute the question: a blank-stage answer is still scored', async () => {
    const storage = rexWithBlank();
    const { root, speech } = mountApp({ storage, lineMs: 1500, plan: () => planOf(qstep(blankQuestion(2))) });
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
    const { root } = mountApp({ storage, lineMs: 1500, plan: () => planOf(qstep(blankQuestion(2))) });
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

  it('a prompt that genuinely fails is muted: the blank-stage answer is not scored', async () => {
    const storage = rexWithBlank();
    const { root, speech } = mountApp({ storage, lineMs: 1500, plan: () => planOf(qstep(blankQuestion(2))) });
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
    const { root, speech } = mountApp({ lineMs: 1000, plan: () => planOf(qstep(seeQuestion({ count: 3, flashMs: 3000 }))) });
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
    const { root, speech } = mountApp({ storage, lineMs: 500, plan: () => planOf(qstep(blankQuestion(2))) });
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
});
