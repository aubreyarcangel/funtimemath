// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildQuestion, type AnswerKind, type QuestionSpec } from '../engine';
import { padFor, total } from '../games/flash-frame/present';
import { click, countersVisible, mountApp, pageMarkup, planOf, questionStep, seeQuestion, setHidden } from './test-support';

const NOW = new Date(2026, 10, 10, 10).getTime();
const FLASH_MS = 3000;

/** Mount the app, pick Rex, start the game and begin the question (a flash of three, unless given another), at the start of its flash. */
async function startFlashQuestion(question: QuestionSpec = seeQuestion({ count: 3, flashMs: FLASH_MS }), kind: AnswerKind = 'practice') {
  const app = mountApp({ lineMs: 300, plan: () => planOf(questionStep(question, kind)) });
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

/** Play one Flash frame question to the moment its flash has ended and the question is asked. */
async function afterFlash(question: QuestionSpec, kind: AnswerKind = 'practice') {
  const app = await startFlashQuestion(question, kind);
  const before = frameRegion(app.root);
  const pageBefore = page(app.root);
  await measureFlash(app.root);
  return { ...app, before, pageBefore };
}

/** The game's whole region of the page, every element, attribute and piece of text in it. */
const frameRegion = (root: HTMLElement) => root.querySelector('.flash-frame')!.outerHTML;
/** The whole page: the document's title and every element, attribute and piece of text in the app. */
const page = (root: HTMLElement) => `${document.title}\n${root.outerHTML}`;

describe('Flash frame: nothing in the page gives the quantity away while it is not shown', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  const teen = (ones: number) => buildQuestion({ skill: 'k-teens', stage: 'counters', fact: { kind: 'teen', ones }, flashMs: FLASH_MS });
  // Pairs of questions that differ only in the quantity flashed.
  const pairs: [string, QuestionSpec, QuestionSpec][] = [
    ['five frame', seeQuestion({ count: 2 }), seeQuestion({ count: 4 })],
    ['ten frame', seeQuestion({ count: 3, target: 10 }), seeQuestion({ count: 8, target: 10 })],
    ['speed stage', seeQuestion({ count: 1, stage: 'fast', flashMs: 500 }), seeQuestion({ count: 5, stage: 'fast', flashMs: 500 })],
    ['two ten frames', teen(2), teen(7)],
  ];

  it.each(pairs)('%s: before and after the flash the region is the same for either quantity, with no counters in it', async (_, a, b) => {
    const one = await afterFlash(a);
    const regionA = frameRegion(one.root);
    expect(one.root.querySelector('.num-btn')).not.toBeNull();
    const two = await afterFlash(b);
    const regionB = frameRegion(two.root);
    expect(regionA).toBe(regionB);
    expect(one.before).toBe(two.before);
    // Nor does anything elsewhere in the page: accessible names, data-* and aria-* attributes, classes.
    expect(page(one.root)).toBe(page(two.root));
    expect(one.pageBefore).toBe(two.pageBefore);
    for (const html of [regionA, one.before]) expect(html).not.toMatch(/data-cell/);
    expect(one.root.querySelector('[data-cell]')).toBeNull();
  });

  // The box the frame keeps: the picture's place, its class, its drawing's viewBox and its frame of boxes.
  const frameBox = (root: HTMLElement) => {
    const picture = root.querySelector('.ff-stage > .picture')!;
    const svg = picture.querySelector('svg')!;
    return { index: [...picture.parentElement!.children].indexOf(picture), cls: picture.className, viewBox: svg.getAttribute('viewBox'), boxes: svg.querySelector('[data-boxes]')!.outerHTML };
  };
  /** Solid counters in view (ones and tens; not the outlined "more" ones). */
  const solidShown = (root: HTMLElement) =>
    countersVisible(root) ? root.querySelectorAll('[data-counters] [data-cell="one"], [data-counters] [data-cell="ten"]').length : 0;
  // Every question of every pair, named by its quantity: each of these tests runs one question.
  const questions = pairs.flatMap(([name, a, b]): [string, QuestionSpec][] => [a, b].map((q) => [`${name}, ${total(q.fact)}`, q]));
  /** A wrong answer that is on the answer pad: one more than the quantity, or one fewer where one more is off the pad. */
  const padMax = (q: QuestionSpec) => { const pad = padFor(q, 0); return typeof pad === 'string' ? 99 : pad.max; };
  const wrongFor = (q: QuestionSpec) => (total(q.fact) + 1 <= padMax(q) ? total(q.fact) + 1 : total(q.fact) - 1);
  const tapKey = (root: HTMLElement, value: number) => click(root.querySelector(`.num-btn[data-value="${value}"]`));

  it.each(questions)('%s: the picture keeps its place, kind and size before, during and after the flash', async (_, q) => {
    const app = await startFlashQuestion(q);
    const box = () => frameBox(app.root);
    const seen = [box()];
    for (let t = 0; t < 10_000 && !app.root.querySelector('.num-btn'); t += 10) {
      if (countersVisible(app.root)) seen.push(box());
      await vi.advanceTimersByTimeAsync(10);
    }
    seen.push(box());
    expect(seen.length).toBeGreaterThan(2);
    for (const s of seen) expect(s).toEqual(seen[0]);
  });

  it.each(questions)('%s: a helped wrong first try shows the counters again in the same box, and so does the answer shown after a wrong fix', async (_, q) => {
    const app = await afterFlash(q);
    const box = frameBox(app.root);
    const n = total(q.fact);
    expect(solidShown(app.root)).toBe(0);
    tapKey(app.root, wrongFor(q));
    await vi.advanceTimersByTimeAsync(10);
    expect(solidShown(app.root)).toBe(n);
    expect(frameBox(app.root)).toEqual(box);
    // Past the pad guard, a wrong fix: the answer is shown with the model.
    await vi.advanceTimersByTimeAsync(500);
    tapKey(app.root, wrongFor(q));
    await vi.advanceTimersByTimeAsync(10);
    expect(solidShown(app.root)).toBe(n);
    expect(frameBox(app.root)).toEqual(box);
  });

  it.each(questions)('%s: a right count brings the counters back in the same box', async (_, q) => {
    const app = await afterFlash(q);
    const box = frameBox(app.root);
    tapKey(app.root, total(q.fact));
    await vi.advanceTimersByTimeAsync(10);
    expect(solidShown(app.root)).toBe(total(q.fact));
    expect(frameBox(app.root)).toEqual(box);
  });

  it('an unhelped miss (a delayed check) moves on with no counters in the page', async () => {
    const app = await afterFlash(seeQuestion({ count: 3 }), 'check');
    tapKey(app.root, 4);
    await vi.advanceTimersByTimeAsync(10);
    expect(app.root.querySelector('.ff-stage > .picture')).not.toBeNull();
    expect(app.root.querySelector('[data-cell]')).toBeNull();
  });

  /**
   * Every distinct state of the whole page while the counters are not shown, from the tile's tap
   * until the question has been asked and heard, then just after a wrong count (a delayed check:
   * unhelped, so "Next one." with nothing revealed). At every tick no hidden counters group holds
   * anything, and the picture's box is the one it has before the flash. The page is the document's
   * title and the app's markup, with only the theme art's copy numbers taken out (`pageMarkup`).
   */
  async function hiddenPages(q: QuestionSpec, wrong: number) {
    const { root, speech } = await startFlashQuestion(q, 'check');
    const box = frameBox(root);
    const seen: string[] = [];
    let flashed = false;
    const look = () => {
      expect(root.querySelectorAll('[data-counters][visibility="hidden"] *')).toHaveLength(0);
      expect(frameBox(root)).toEqual(box);
      if (countersVisible(root)) return void (flashed = true);
      const html = `${document.title}\n${pageMarkup(root)}`;
      if (seen.at(-1) !== html) seen.push(html);
    };
    for (let t = 0; t < 10_000 && (!root.querySelector('.num-btn') || t < 6000); t += 10) {
      look();
      await vi.advanceTimersByTimeAsync(10);
    }
    look();
    tapKey(root, wrong);
    look();
    await vi.advanceTimersByTimeAsync(10);
    look();
    expect(flashed).toBe(true);
    expect(speech.texts().at(-1)).toBe('Next one.');
    return seen;
  }

  it.each(pairs)('%s: every state of the page while the picture is hidden, through "Look!", the question heard and an unhelped miss, is the same for either quantity', async (_, a, b) => {
    // A count wrong for both quantities.
    const wrong = 0;
    expect([total(a.fact), total(b.fact)]).not.toContain(wrong);
    const one = await hiddenPages(a, wrong);
    const two = await hiddenPages(b, wrong);
    expect(one.length).toBeGreaterThan(2);
    expect(one).toEqual(two);
    for (const html of one) expect(html).not.toMatch(/data-cell/);
  });
});
