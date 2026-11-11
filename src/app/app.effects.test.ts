// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildQuestion, type QuestionSpec } from '../engine';
import { click, countersVisible, mountApp, pageMarkup, planOf, qstep, seeQuestion, setHidden } from './test-support';

const NOW = new Date(2026, 10, 10, 10).getTime();
const FLASH_MS = 3000;

async function startFlashQuestion() {
  const app = mountApp({ lineMs: 300, plan: () => planOf(qstep(seeQuestion({ count: 3, flashMs: FLASH_MS }))) });
  click(app.root.querySelector('.card.rex'));
  await vi.advanceTimersByTimeAsync(2000);
  click(app.root.querySelector('.tile'));
  return app;
}

/** Step the clock in 10 ms ticks and measure how long the counters stay on screen from the next time they appear. */
async function measureFlash(root: HTMLElement): Promise<number> {
  let shownAt: number | null = null;
  for (let t = 0; t < 10_000; t += 10) {
    const visible = countersVisible(root);
    if (shownAt === null && visible) shownAt = t;
    if (shownAt !== null && !visible) return t - shownAt;
    await vi.advanceTimersByTimeAsync(10);
  }
  throw new Error('the flash never ended');
}

const looks = (texts: string[]) => texts.filter((t) => t === 'Look!').length;

describe('effects of the session screen', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    vi.useRealTimers();
    setHidden(false);
  });

  it('a flash shows the counters for flashMs', async () => {
    const { root } = await startFlashQuestion();
    const shown = await measureFlash(root);
    expect(shown).toBeGreaterThanOrEqual(FLASH_MS);
    expect(shown).toBeLessThanOrEqual(FLASH_MS + 50);
  });

  it('hidden during the flash: the question is presented again once, and the new flash lasts the full flashMs', async () => {
    const { root, speech } = await startFlashQuestion();
    await vi.advanceTimersByTimeAsync(400);
    expect(countersVisible(root)).toBe(true);
    await vi.advanceTimersByTimeAsync(1000);
    setHidden(true);
    await vi.advanceTimersByTimeAsync(500);
    const before = looks(speech.texts());
    setHidden(false);
    const shown = await measureFlash(root);
    expect(looks(speech.texts()) - before).toBe(1);
    expect(shown).toBeGreaterThanOrEqual(FLASH_MS);
    expect(shown).toBeLessThanOrEqual(FLASH_MS + 50);
  });

  it('hidden before the flash: one "Look!" after coming back, then the full flash', async () => {
    const { root, speech } = await startFlashQuestion();
    await vi.advanceTimersByTimeAsync(100);
    setHidden(true);
    await vi.advanceTimersByTimeAsync(5000);
    expect(countersVisible(root)).toBe(false);
    const before = looks(speech.texts());
    setHidden(false);
    const shown = await measureFlash(root);
    expect(looks(speech.texts()) - before).toBe(1);
    expect(shown).toBeGreaterThanOrEqual(FLASH_MS);
    expect(shown).toBeLessThanOrEqual(FLASH_MS + 50);
  });

  it('nothing from a session keeps running after leaving it', async () => {
    const { root, speech } = await startFlashQuestion();
    await vi.advanceTimersByTimeAsync(400);
    const before = speech.texts().length;
    click(root.querySelector('.session .topbar .icon-btn'));
    await vi.advanceTimersByTimeAsync(10_000);
    expect(root.querySelector('.hub')).not.toBeNull();
    // Only the hub prompt was said; no flash ending, no question prompt.
    expect(speech.texts().slice(before)).toEqual(['Pick a game!']);
  });
});

describe('Flash frame: while the picture is hidden, nothing in the page gives the quantity away', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  /**
   * Every distinct state of the whole page while the counters are not shown, from the tile's tap
   * until the question has been asked and heard, then just after a wrong count (`check`: unhelped,
   * so "Next one." with nothing revealed). At each one, no hidden counters group holds anything.
   */
  async function hiddenPages(q: QuestionSpec, wrong: number) {
    const { root, speech } = mountApp({ lineMs: 300, plan: () => planOf(qstep(q, 'check')) });
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(2000);
    click(root.querySelector('.tile'));
    const seen: string[] = [];
    let flashed = false;
    const look = () => {
      expect(root.querySelectorAll('[data-counters][visibility="hidden"] *')).toHaveLength(0);
      if (countersVisible(root)) return void (flashed = true);
      const html = pageMarkup(root);
      if (seen.at(-1) !== html) seen.push(html);
    };
    for (let t = 0; t < 10_000 && (!root.querySelector('.num-btn') || t < 6000); t += 10) {
      look();
      await vi.advanceTimersByTimeAsync(10);
    }
    look();
    click(root.querySelector(`.num-btn[data-value="${wrong}"]`));
    look();
    await vi.advanceTimersByTimeAsync(10);
    look();
    expect(flashed).toBe(true);
    // An unhelped miss: "Next one.", with nothing revealed.
    expect(speech.texts().at(-1)).toBe('Next one.');
    return seen;
  }

  const teen = (ones: number) => buildQuestion({ skill: 'k-teens', stage: 'counters', fact: { kind: 'teen', ones }, flashMs: FLASH_MS });
  // Pairs of questions that differ only in the quantity flashed, and a count wrong for both.
  const pairs: [string, QuestionSpec, QuestionSpec, number][] = [
    ['five frame', seeQuestion({ count: 2 }), seeQuestion({ count: 4 }), 0],
    ['ten frame', seeQuestion({ count: 3, target: 10 }), seeQuestion({ count: 8, target: 10 }), 0],
    ['speed stage', seeQuestion({ count: 1, stage: 'fast', flashMs: 500 }), seeQuestion({ count: 5, stage: 'fast', flashMs: 500 }), 0],
    ['two ten frames', teen(2), teen(7), 0],
  ];

  it.each(pairs)('%s: before and after the flash, and after an unhelped miss, the page is the same for either quantity', async (_, a, b, wrong) => {
    const one = await hiddenPages(a, wrong);
    const two = await hiddenPages(b, wrong);
    expect(one.length).toBeGreaterThan(2);
    expect(one).toEqual(two);
    for (const html of one) expect(html).not.toMatch(/data-cell/);
  });

  it.each(pairs)('%s: the picture keeps its place, class and size before, during and after the flash', async (_, q) => {
    const { root } = mountApp({ lineMs: 300, plan: () => planOf(qstep(q)) });
    click(root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(2000);
    click(root.querySelector('.tile'));
    const box = () => {
      const picture = root.querySelector('.ff-stage > .picture')!;
      const svg = picture.querySelector('svg')!;
      return { index: [...picture.parentElement!.children].indexOf(picture), cls: picture.className, viewBox: svg.getAttribute('viewBox'), boxes: svg.querySelector('[data-boxes]')!.outerHTML };
    };
    const seen = [box()];
    let shown = 0;
    for (let t = 0; t < 10_000 && !root.querySelector('.num-btn'); t += 10) {
      if (countersVisible(root)) shown++;
      seen.push(box());
      await vi.advanceTimersByTimeAsync(10);
    }
    seen.push(box());
    expect(shown).toBeGreaterThan(0);
    for (const s of seen) expect(s).toEqual(seen[0]);
  });
});
