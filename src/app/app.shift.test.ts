// @vitest-environment happy-dom
// Shifting a ten in the running app (issue #11 part A, issue #49): the parts in turn, the move between the
// steps, help on each part, the celebration, and a page that gives no part away before it is given.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildQuestion, createMemoryStorage, deserialize, shiftParts, type AnswerKind, type QuestionSpec, type ShiftPart } from '../engine';
import { GROUP_MOVE_MS, HIGHLIGHT_HOLD_MS } from '../games/make-ten-mover';
import { click, mountApp, padButton, questionStep, sparkleWithMakeTen } from './test-support';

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
  const app = mountApp({ storage, lineMs: 400, reducedMotion: false, games: ['flash-frame', 'bond-builder', GAME], plan: () => ({ game: GAME, steps: questions.map((q) => questionStep(q, kind)) }) });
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

/** The parts asked of n (the engine's, so these tests hold with `SHIFT_FIRST_STEP_BOTH_PARTS` either way). */
const partsOf = (n: number) => shiftParts(n);
const STEP_TWO = partsOf(43).findIndex((p) => p.step === 1);
const padKeys = (p: ShiftPart) => (p.role === 'tens' ? [10, 20, 30, 40, 50, 60, 70, 80, 90] : [...Array(p.step === 0 ? 11 : 21).keys()]);
const padIs = (root: HTMLElement, p: ShiftPart) => JSON.stringify(keys(root)) === JSON.stringify(padKeys(p));
/** What the counters stage says for part `i` of n. */
function askAt(n: number, i: number): string {
  const p = partsOf(n)[i]!;
  const first = partsOf(n).findIndex((x) => x.step === p.step) === i;
  const tens = n - (n % 10) - (p.step === 1 ? 10 : 0);
  if (p.step === 1) return first ? 'Shift a ten. What are the two parts now?' : `One part is ${tens}. What's the other part?`;
  if (p.role === 'tens') return `Here are ${n}. What are the two parts?`;
  return first ? `Here are ${n}. One part is ${tens}. What's the other part?` : `One part is ${tens}. What's the other part?`;
}
const wrongFor = (p: ShiftPart) => (p.role === 'tens' ? p.value + 10 : p.value === 0 ? 1 : p.value - 1);
/** Where part (step, role) is in the order asked, or -1 when it is not asked. */
const indexOf = (n: number, step: 0 | 1, role: 'tens' | 'ones') => partsOf(n).findIndex((p) => p.step === step && p.role === role);

describe('shifting a ten in the running app', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('counters, right first time: each part on its pad and said in turn, the ten crossing over between the steps, then the celebration', async () => {
    const { root, said, storage } = await open([shift(43)]);
    for (const [i, p] of partsOf(43).entries()) {
      await until(() => padIs(root, p));
      expect(root.querySelector('.pad.tens-pad') !== null, `part ${i}`).toBe(p.role === 'tens');
      expect(root.querySelectorAll('.picture.shift-ten [data-small-ten]')).toHaveLength(4);
      expect(root.querySelectorAll('[data-crossed]')).toHaveLength(p.step === 0 ? 0 : 1);
      await vi.advanceTimersByTimeAsync(3000);
      expect(said().at(-1), `part ${i}`).toBe(askAt(43, i));
      expect(written(root)).toEqual([]);
      click(padButton(root, p.value));
      if (i === STEP_TWO - 1) {
        // The ten is highlighted on its gold tile, nothing crossed out yet (R49, R131); then it moves, as one group,
        // with nothing to answer.
        expect(root.querySelector('.picture.shift-ten .held [data-small-ten]')).not.toBeNull();
        expect(root.querySelector('.picture.shift-ten .held [data-highlight]')).not.toBeNull();
        expect(root.querySelector('[data-crossed], .moving')).toBeNull();
        expect(root.querySelector('.num-btn')).toBeNull();
        await vi.advanceTimersByTimeAsync(HIGHLIGHT_HOLD_MS - 10);
        expect(root.querySelector('.held')).not.toBeNull();
        await until(() => root.querySelector('.picture.shift-ten [data-shifted-ten].moving') !== null);
        expect(root.querySelector('.held')).toBeNull();
        expect(root.querySelector('.num-btn')).toBeNull();
        await vi.advanceTimersByTimeAsync(GROUP_MOVE_MS + 10);
      }
    }
    expect(root.querySelector('.celebrate')).not.toBeNull();
    await vi.advanceTimersByTimeAsync(10);
    expect(said().at(-1)).toBe('40 and 3 is the same as 30 and 13.');
    expect(saved(storage).skills[SKILL]!.stages.counters!.window).toEqual([true]);
  });

  it('help on each part, then right fixes: celebrated, not right first time', async () => {
    const { root, said, storage } = await open([shift(27)]);
    for (const [i, p] of partsOf(27).entries()) {
      await until(() => padIs(root, p));
      await vi.advanceTimersByTimeAsync(3000);
      click(padButton(root, wrongFor(p)));
      await vi.advanceTimersByTimeAsync(10);
      const again = p.step === 0 ? askAt(27, i) : `Cross out a ten and move it over. ${p.role === 'tens' ? 'What are the two parts now?' : "One part is 10. What's the other part?"}`;
      expect(said().at(-1), `part ${i}`).toBe(`Let's look together. ${again}`);
      await until(() => padButton(root, p.value) !== null);
      click(padButton(root, p.value));
      if (i === STEP_TWO - 1) await vi.advanceTimersByTimeAsync(HIGHLIGHT_HOLD_MS + GROUP_MOVE_MS + 10);
    }
    expect(root.querySelector('.celebrate')).not.toBeNull();
    expect(saved(storage).skills[SKILL]!.stages.counters!.window).toEqual([false]);
  });

  it('one wrong part is enough: every other part right and the last one helped is not right first time', async () => {
    const { root, storage } = await open([shift(43)]);
    const parts = partsOf(43);
    for (const [i, p] of parts.entries()) {
      await until(() => padIs(root, p));
      if (i === parts.length - 1) {
        click(padButton(root, 12));
        await vi.advanceTimersByTimeAsync(10);
      }
      click(padButton(root, p.value));
      if (i === STEP_TWO - 1) await vi.advanceTimersByTimeAsync(HIGHLIGHT_HOLD_MS + GROUP_MOVE_MS + 10);
    }
    expect(root.querySelector('.celebrate')).not.toBeNull();
    expect(saved(storage).skills[SKILL]!.stages.counters!.window).toEqual([false]);
  });

  it('blank stage: the stage area is the same for 43 and 47, and for 23 and 43, through every part; no counter in it', async () => {
    async function pages(n: number) {
      const { root } = await open([shift(n, 'blank')]);
      const seen: string[] = [];
      for (const p of partsOf(n)) {
        await until(() => padIs(root, p));
        const html = stageOf(root);
        if (seen.at(-1) !== html) seen.push(html);
        click(padButton(root, p.value));
      }
      for (const html of seen) expect(html).not.toMatch(/data-cell|data-small-ten|data-shifted|data-cross/);
      return seen;
    }
    const a = await pages(43);
    expect(a).toEqual(await pages(47));
    expect(a).toEqual(await pages(23));
  });

  it('numerals stage: the bond as each part is asked; after the shift two question marks, the 40 and 3 crossed out and the arrow marked 10', async () => {
    const { root } = await open([shift(43, 'numerals')]);
    const bond = () => [...root.querySelectorAll('.shift-bond-panel svg.shift-bond text')].map((t) => t.textContent);
    const ring = () => root.querySelector('.shift-bond-panel svg.shift-bond [data-asking]')?.getAttribute('cx');
    const seen: (string | null)[][] = [];
    const rings: (string | null | undefined)[] = [];
    for (const p of partsOf(43)) {
      await until(() => padIs(root, p));
      seen.push(bond());
      rings.push(ring());
      click(padButton(root, p.value));
    }
    if (indexOf(43, 0, 'tens') !== -1) expect(seen[indexOf(43, 0, 'tens')]).toEqual(['43', '?', '?']);
    expect(seen[indexOf(43, 0, 'ones')]).toEqual(['43', '40', '?']);
    expect(seen[indexOf(43, 1, 'tens')]).toEqual(['43', '?', '?', '40', '3', '10']);
    expect(seen[indexOf(43, 1, 'ones')]).toEqual(['43', '30', '?', '40', '3', '10']);
    expect(rings[indexOf(43, 1, 'tens')]).not.toBe(rings[indexOf(43, 1, 'ones')]);
    expect(rings[indexOf(43, 0, 'ones')]).toBe(rings[indexOf(43, 1, 'ones')]);
  });

  it('missing stage: 43 = ? + ? as each part is asked, the box asked marked; after the shift the 40 and the 3 small above', async () => {
    const { root } = await open([shift(43, 'missing')]);
    const eq = () => [...root.querySelectorAll('.numerals > .tok')].map((t) => (t.classList.contains('box') ? `${t.classList.contains('asking') ? '[☐]' : '☐'}${t.textContent}` : t.textContent)).join(' ');
    const seen: string[] = [];
    for (const p of partsOf(43)) {
      await until(() => padIs(root, p));
      seen.push(eq());
      if (p.step === 1) {
        expect([...root.querySelectorAll('.numerals .was')].map((w) => [w.textContent, w.getAttribute('aria-hidden')])).toEqual([
          ['40', 'true'],
          ['3', 'true'],
        ]);
      }
      expect(written(root)).not.toContain(String(p.value));
      click(padButton(root, p.value));
    }
    if (indexOf(43, 0, 'tens') !== -1) expect(seen[indexOf(43, 0, 'tens')]).toBe('43 = [☐] + ☐');
    expect(seen[indexOf(43, 0, 'ones')]).toBe('43 = 40 + [☐]');
    expect(seen[indexOf(43, 1, 'tens')]).toBe('43 = [☐]40 + ☐3');
    expect(seen[indexOf(43, 1, 'ones')]).toBe('43 = 3040 + [☐]3');
  });
});
