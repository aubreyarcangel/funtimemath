// @vitest-environment happy-dom
// Shifting a ten in the running app (issue #11 part A): both steps, the move between them, help, the
// celebration, and a hidden picture that gives nothing away.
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

  it('counters, right first time: 43 on 0 to 10, the ten crosses over, 13 on 0 to 20, the celebration', async () => {
    const { root, said, storage } = await open([shift(43)]);
    await until(() => padButton(root, 0) !== null);
    expect(keys(root)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(root.querySelectorAll('.picture.shift-ten [data-small-ten]')).toHaveLength(4);
    await vi.advanceTimersByTimeAsync(3000);
    expect(said()).toEqual(["Here are 43. One part is 40. What's the other part?"]);
    expect(written(root)).toEqual([]);
    click(padButton(root, 3));
    // The ten moves, as one group, with nothing to answer.
    expect(root.querySelector('.picture.shift-ten [data-shifted-ten].moving')).not.toBeNull();
    expect(padButton(root, 0)).toBeNull();
    await vi.advanceTimersByTimeAsync(GROUP_MOVE_MS + 10);
    await until(() => padButton(root, 20) !== null);
    expect(root.querySelector('[data-shifted-ten].moving')).toBeNull();
    expect(root.querySelectorAll('[data-crossed]')).toHaveLength(1);
    expect(written(root)).toEqual([]);
    await vi.advanceTimersByTimeAsync(3000);
    expect(said().at(-1)).toBe("Shift a ten. One part is 30. What's the other part?");
    click(padButton(root, 13));
    expect(root.querySelector('.celebrate')).not.toBeNull();
    await vi.advanceTimersByTimeAsync(10);
    expect(said().at(-1)).toBe('40 and 3 is the same as 30 and 13.');
    expect(saved(storage).skills[SKILL]!.stages.counters!.window).toEqual([true]);
  });

  it('a helped wrong second step: the move said as help, then a right fix is celebrated, not right first time', async () => {
    const { root, said, storage } = await open([shift(27)]);
    await until(() => padButton(root, 0) !== null);
    click(padButton(root, 7));
    await vi.advanceTimersByTimeAsync(GROUP_MOVE_MS + 10);
    await until(() => padButton(root, 20) !== null);
    click(padButton(root, 7));
    await vi.advanceTimersByTimeAsync(10);
    expect(said().at(-1)).toBe("Let's look together. Cross out a ten and move it over. One part is 10. What's the other part?");
    await until(() => padButton(root, 17) !== null);
    click(padButton(root, 17));
    expect(root.querySelector('.celebrate')).not.toBeNull();
    expect(saved(storage).skills[SKILL]!.stages.counters!.window).toEqual([false]);
  });

  it('blank stage: the stage area is the same for 43 and 47, and for 23 and 43, through both steps; no counter in it', async () => {
    async function pages(n: number) {
      const { root } = await open([shift(n, 'blank')]);
      const seen: string[] = [];
      const look = () => {
        const html = stageOf(root);
        if (seen.at(-1) !== html) seen.push(html);
      };
      await until(() => padButton(root, 0) !== null);
      look();
      click(padButton(root, n % 10));
      await until(() => padButton(root, 20) !== null);
      look();
      for (const html of seen) expect(html).not.toMatch(/data-cell|data-small-ten|data-shifted|data-cross/);
      return seen;
    }
    const a = await pages(43);
    expect(a).toEqual(await pages(47));
    expect(a).toEqual(await pages(23));
  });

  it('numerals stage: the bond, 40 and a question mark; then 30 with the 40 and 3 crossed out and the arrow marked 10; never 13 before it is given', async () => {
    const { root } = await open([shift(43, 'numerals')]);
    await until(() => padButton(root, 0) !== null);
    const bond = () => [...root.querySelectorAll('.shift-bond-panel svg.shift-bond text')].map((t) => t.textContent);
    expect(bond()).toEqual(['43', '40', '?']);
    expect(written(root)).not.toContain('3');
    click(padButton(root, 3));
    await until(() => padButton(root, 20) !== null);
    expect(bond()).toEqual(['43', '30', '?', '40', '3', '10']);
    expect(written(root)).not.toContain('13');
    // The model's place is kept, empty and hidden.
    expect(root.querySelector('.picture.shift-ten.room [data-small-ten]')).toBeNull();
  });

  it('missing stage: 43 = 40 + ☐, then 43 = 30 + ☐ with the 40 and the 3 small above', async () => {
    const { root } = await open([shift(43, 'missing')]);
    await until(() => padButton(root, 0) !== null);
    const eq = () => [...root.querySelectorAll('.numerals .tok')].map((t) => (t.classList.contains('box') ? `☐${t.textContent}` : t.textContent)).join(' ');
    expect(eq()).toBe('43 = 40 + ☐');
    click(padButton(root, 3));
    await until(() => padButton(root, 20) !== null);
    expect(eq()).toBe('43 = 3040 + ☐3');
    expect([...root.querySelectorAll('.numerals .was')].map((w) => [w.textContent, w.getAttribute('aria-hidden')])).toEqual([
      ['40', 'true'],
      ['3', 'true'],
    ]);
    expect(written(root)).not.toContain('13');
  });
});
