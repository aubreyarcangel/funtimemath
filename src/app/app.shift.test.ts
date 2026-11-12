// @vitest-environment happy-dom
// Shifting a ten in the running app (issue #11 part A, issue #49): both parts of each bond, the move
// between the steps, help on each part, the celebration, and a page that gives no part away before it is given.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildQuestion, createMemoryStorage, deserialize, type AnswerKind, type QuestionSpec } from '../engine';
import { GROUP_MOVE_MS } from '../games/make-ten-mover';
import { click, mountApp, padButton, qstep, sparkleWithMakeTen } from './test-support';

const NOW = new Date(2026, 10, 12, 10).getTime();
const GAME = 'make-ten-mover';
const SKILL = 'g1-shift-a-ten';
const shift = (n: number, stage: QuestionSpec['stage'] = 'counters') => buildQuestion({ skill: SKILL, stage, fact: { kind: 'shift-ten', n }, flashMs: 3000 });

function sparkle() {
  const storage = createMemoryStorage();
  // Shifting a ten open at counters, as the next ten's counters gate opens it.
  const raw = JSON.parse(sparkleWithMakeTen());
  raw.skills[SKILL].stages.counters = { ...raw.skills[SKILL].stages.counters, status: 'practice' };
  storage.setItem('funtimemath:profile:sparkle', JSON.stringify(raw));
  return storage;
}
const saved = (storage: ReturnType<typeof createMemoryStorage>) => deserialize(storage.getItem('funtimemath:profile:sparkle')!);

async function open(questions: QuestionSpec[], kind: AnswerKind = 'practice') {
  const storage = sparkle();
  const app = mountApp({ storage, lineMs: 400, reducedMotion: false, games: ['flash-frame', 'bond-builder', GAME], plan: () => ({ game: GAME, steps: questions.map((q) => qstep(q, kind)) }) });
  click(app.root.querySelector('.card.sparkle'));
  await vi.advanceTimersByTimeAsync(3000);
  const before = app.speech.log.length;
  click(app.root.querySelector(`.tile[data-game="${GAME}"]`));
  const said = () => app.speech.log.slice(before).map((l) => l.text).filter((t) => t !== '');
  return { ...app, storage, said };
}

async function until(cond: () => boolean, limit = 5000): Promise<void> {
  for (let t = 0; t < limit; t++) {
    if (cond()) return;
    await vi.advanceTimersByTimeAsync(1);
  }
  throw new Error('never happened');
}
const keys = (root: HTMLElement) => [...root.querySelectorAll('.num-btn[data-value]')].map((b) => Number(b.getAttribute('data-value')));
/** The question's stage area: everything but the pad and the chrome. */
const stageOf = (root: HTMLElement) => root.querySelector('.mtm-stage')!.outerHTML;
/** Every number written in the stage area as text or an aria-label. */
const written = (root: HTMLElement) =>
  [...root.querySelectorAll('.mtm-stage *')]
    .flatMap((e) => [...[...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent ?? ''), e.getAttribute('aria-label') ?? ''])
    .flatMap((t) => t.match(/\d+/g) ?? []);

describe('shifting a ten in the running app', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('counters, right first time: 40 on the tens pad, 3 on 0 to 10, the ten crosses over, 30 on the tens pad, 13 on 0 to 20, the celebration', async () => {
    const { root, said, storage } = await open([shift(43)]);
    await until(() => padButton(root, 10) !== null);
    expect(keys(root)).toEqual([10, 20, 30, 40, 50, 60, 70, 80, 90]);
    expect(root.querySelector('.pad.tens-pad')).not.toBeNull();
    expect(root.querySelectorAll('.picture.shift-ten [data-small-ten]')).toHaveLength(4);
    await vi.advanceTimersByTimeAsync(3000);
    expect(said()).toEqual(['Here are 43. What are the two parts?']);
    expect(written(root)).toEqual([]);
    click(padButton(root, 40));
    await until(() => padButton(root, 0) !== null);
    expect(keys(root)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    await vi.advanceTimersByTimeAsync(3000);
    expect(said().at(-1)).toBe("One part is 40. What's the other part?");
    click(padButton(root, 3));
    // The ten moves, as one group, with nothing to answer.
    expect(root.querySelector('.picture.shift-ten [data-shifted-ten].moving')).not.toBeNull();
    expect(root.querySelector('.num-btn')).toBeNull();
    await vi.advanceTimersByTimeAsync(GROUP_MOVE_MS + 10);
    await until(() => padButton(root, 90) !== null);
    expect(root.querySelector('[data-shifted-ten].moving')).toBeNull();
    expect(root.querySelectorAll('[data-crossed]')).toHaveLength(1);
    expect(written(root)).toEqual([]);
    await vi.advanceTimersByTimeAsync(3000);
    expect(said().at(-1)).toBe('Shift a ten. What are the two parts now?');
    click(padButton(root, 30));
    await until(() => padButton(root, 20) !== null);
    expect(keys(root)).toEqual([...Array(21).keys()]);
    await vi.advanceTimersByTimeAsync(3000);
    expect(said().at(-1)).toBe("One part is 30. What's the other part?");
    click(padButton(root, 13));
    expect(root.querySelector('.celebrate')).not.toBeNull();
    await vi.advanceTimersByTimeAsync(10);
    expect(said().at(-1)).toBe('40 and 3 is the same as 30 and 13.');
    expect(saved(storage).skills[SKILL]!.stages.counters!.window).toEqual([true]);
  });

  it('help on each part, then right fixes: celebrated, not right first time', async () => {
    const { root, said, storage } = await open([shift(27)]);
    const helped = async (wrong: number, right: number, line: string) => {
      await until(() => padButton(root, wrong) !== null && padButton(root, right) !== null);
      await vi.advanceTimersByTimeAsync(3000);
      click(padButton(root, wrong));
      await vi.advanceTimersByTimeAsync(10);
      expect(said().at(-1)).toBe(line);
      await until(() => padButton(root, right) !== null);
      click(padButton(root, right));
    };
    await helped(30, 20, "Let's look together. Here are 27. What are the two parts?");
    await helped(6, 7, "Let's look together. One part is 20. What's the other part?");
    await vi.advanceTimersByTimeAsync(GROUP_MOVE_MS + 10);
    await helped(20, 10, "Let's look together. Cross out a ten and move it over. What are the two parts now?");
    await helped(16, 17, "Let's look together. Cross out a ten and move it over. One part is 10. What's the other part?");
    expect(root.querySelector('.celebrate')).not.toBeNull();
    expect(saved(storage).skills[SKILL]!.stages.counters!.window).toEqual([false]);
  });

  it('one wrong part is enough: three right and one helped is not right first time', async () => {
    const { root, storage } = await open([shift(43)]);
    for (const v of [40, 3, 30]) {
      await until(() => padButton(root, v) !== null);
      click(padButton(root, v));
      await vi.advanceTimersByTimeAsync(GROUP_MOVE_MS + 10);
    }
    await until(() => padButton(root, 12) !== null);
    click(padButton(root, 12));
    await vi.advanceTimersByTimeAsync(10);
    click(padButton(root, 13));
    expect(root.querySelector('.celebrate')).not.toBeNull();
    expect(saved(storage).skills[SKILL]!.stages.counters!.window).toEqual([false]);
  });

  it('blank stage: the stage area is the same for 43 and 47, and for 23 and 43, through all four parts; no counter in it', async () => {
    async function pages(n: number) {
      const { root } = await open([shift(n, 'blank')]);
      const seen: string[] = [];
      const look = () => {
        const html = stageOf(root);
        if (seen.at(-1) !== html) seen.push(html);
      };
      for (const [v, next] of [[n - (n % 10), 0], [n % 10, 90], [n - (n % 10) - 10, 20]] as const) {
        await until(() => padButton(root, v) !== null);
        look();
        click(padButton(root, v));
        await until(() => padButton(root, next) !== null);
      }
      look();
      for (const html of seen) expect(html).not.toMatch(/data-cell|data-small-ten|data-shifted|data-cross/);
      return seen;
    }
    const a = await pages(43);
    expect(a).toEqual(await pages(47));
    expect(a).toEqual(await pages(23));
  });

  it('numerals stage: 43 over two question marks, each filled in turn; after the shift two question marks, the 40 and 3 crossed out and the arrow marked 10', async () => {
    const { root } = await open([shift(43, 'numerals')]);
    const bond = () => [...root.querySelectorAll('.shift-bond-panel svg.shift-bond text')].map((t) => t.textContent);
    const ring = () => root.querySelector('.shift-bond-panel svg.shift-bond [data-asking]')?.getAttribute('cx');
    await until(() => padButton(root, 40) !== null);
    expect(bond()).toEqual(['43', '?', '?']);
    const tensRing = ring();
    expect(new Set(written(root))).toEqual(new Set(['43']));
    click(padButton(root, 40));
    await until(() => padButton(root, 3) !== null);
    expect(bond()).toEqual(['43', '40', '?']);
    expect(ring()).not.toBe(tensRing);
    click(padButton(root, 3));
    await until(() => padButton(root, 90) !== null);
    expect(bond()).toEqual(['43', '?', '?', '40', '3', '10']);
    expect(ring()).toBe(tensRing);
    click(padButton(root, 30));
    await until(() => padButton(root, 20) !== null);
    expect(bond()).toEqual(['43', '30', '?', '40', '3', '10']);
    expect(written(root)).not.toContain('13');
    // The model's place is kept, empty and hidden.
    expect(root.querySelector('.picture.shift-ten.room [data-small-ten]')).toBeNull();
  });

  it('missing stage: 43 = ☐ + ☐, filled in turn; then 43 = ☐ + ☐ with the 40 and the 3 small above, filled in turn', async () => {
    const { root } = await open([shift(43, 'missing')]);
    const eq = () => [...root.querySelectorAll('.numerals > .tok')].map((t) => (t.classList.contains('box') ? `${t.classList.contains('asking') ? '[☐]' : '☐'}${t.textContent}` : t.textContent)).join(' ');
    await until(() => padButton(root, 40) !== null);
    expect(eq()).toBe('43 = [☐] + ☐');
    click(padButton(root, 40));
    await until(() => padButton(root, 3) !== null);
    expect(eq()).toBe('43 = 40 + [☐]');
    click(padButton(root, 3));
    await until(() => padButton(root, 90) !== null);
    expect(eq()).toBe('43 = [☐]40 + ☐3');
    expect([...root.querySelectorAll('.numerals .was')].map((w) => [w.textContent, w.getAttribute('aria-hidden')])).toEqual([
      ['40', 'true'],
      ['3', 'true'],
    ]);
    expect(written(root)).not.toContain('30');
    click(padButton(root, 30));
    await until(() => padButton(root, 20) !== null);
    expect(eq()).toBe('43 = 3040 + [☐]3');
    expect(written(root)).not.toContain('13');
  });
});
