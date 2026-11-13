// @vitest-environment happy-dom
// Subtracting within 100 (issue #12) in the running app: reached from the grown-up's try-out, the counters
// stage from the tap to the celebration on the tens and ones pad, and a hidden picture holding no answer.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildQuestion, createMemoryStorage, type QuestionSpec, type Stage } from '../engine';
import { click, mountApp, pageMarkup, questionStep, sparkleWithMakeTen } from './test-support';
import { GROWN_UP_HOLD_MS } from './tryout';

const NOW = new Date(2026, 10, 12, 10).getTime();
const GAME = 'make-ten-mover';
const SKILL = 'g1-subtract-within-100';
const sub = (a: number, b: number, stage: Stage = 'counters'): QuestionSpec => buildQuestion({ skill: SKILL, stage, fact: { kind: 'subtract-across', a, b }, flashMs: 3000 });

async function open(questions: QuestionSpec[]) {
  const storage = createMemoryStorage();
  storage.setItem('funtimemath:profile:sparkle', sparkleWithMakeTen());
  const app = mountApp({ storage, lineMs: 400, plan: () => ({ game: GAME, steps: questions.map((q) => questionStep(q, 'practice')) }) });
  click(app.root.querySelector('.card.sparkle'));
  await vi.advanceTimersByTimeAsync(3000);
  const before = app.speech.log.length;
  click(app.root.querySelector(`.tile[data-game="${GAME}"]`));
  const said = () => app.speech.log.slice(before).map((l) => l.text).filter((t) => t !== '');
  return { ...app, said };
}

const target = (root: HTMLElement) => root.querySelector<HTMLElement>('[data-present]');
/** A group under way: highlighted before its move (R49, R131), or moving. */
const moving = (root: HTMLElement) => root.querySelector('.picture.take-within-100 .moving, .picture.take-within-100 .held') !== null;
const tensKey = (root: HTMLElement, row: 'tens' | 'ones', v: number) => root.querySelector<HTMLElement>(`.tens-ones-pad [data-row="${row}"][data-key="${v}"]`);
function tap(el: Element | null) {
  if (!el) throw new Error('nothing to tap');
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 }));
  el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 }));
  (el as HTMLElement).click();
}
async function until(cond: () => boolean, limit = 8000): Promise<void> {
  for (let t = 0; t < limit; t++) {
    if (cond()) return;
    await vi.advanceTimersByTimeAsync(1);
  }
  throw new Error('never happened');
}

describe('subtracting within 100 in the running app', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => void vi.useRealTimers());

  it('is reachable from the grown-up\'s try-out at every stage, and plays on its own picture or in numerals', async () => {
    for (const stage of ['counters', 'blank', 'numerals', 'missing'] as const) {
      const storage = createMemoryStorage();
      const { root } = mountApp({ storage, lineMs: 50 });
      click(root.querySelector('.card.sparkle'));
      root.querySelector('.hub .topbar .who')!.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, bubbles: true, cancelable: true }));
      await vi.advanceTimersByTimeAsync(GROWN_UP_HOLD_MS);
      click(root.querySelector('.gu-menu [data-go="tryout"]'));
      const button = root.querySelector<HTMLElement>(`.tryouts button[data-skill="${SKILL}"][data-stage="${stage}"]`);
      expect(button, stage).not.toBeNull();
      click(button);
      await vi.advanceTimersByTimeAsync(2000);
      expect(root.querySelector('.make-ten-mover'), stage).not.toBeNull();
      expect(root.querySelector('.picture.take-within-100'), stage).not.toBeNull();
    }
  });

  it('25 − 6 at counters: "Here are 25.", an untimed tap, three moves, the question on the tens and ones pad, then the celebration with the work', async () => {
    const { root, said } = await open([sub(25, 6)]);
    await until(() => target(root) !== null);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(said()).toContain('Here are 25.');
    expect(root.querySelector('.tens-ones-pad')).toBeNull();
    expect(moving(root)).toBe(false);
    click(target(root));
    expect(moving(root)).toBe(true);
    await until(() => root.querySelector('.tens-ones-pad') !== null);
    expect(moving(root)).toBe(false);
    expect(root.querySelector('.picture.take-within-100 [data-cover]')).not.toBeNull();
    await until(() => said().some((t) => t.includes('25 take away 6. How many are left?')));
    tap(tensKey(root, 'tens', 10));
    tap(tensKey(root, 'ones', 9));
    await until(() => root.querySelector('.celebrate') !== null);
    expect(root.querySelector('.celebrate .work-steps')?.textContent?.replace(/\s+/g, '')).toBe('25−5=2020−1=19');
    expect(root.querySelector('.picture.take-within-100 [data-cover]')).toBeNull();
    await until(() => said().some((t) => t.startsWith('25 take away 5 is 20.')));
    expect(said()).toContain('25 take away 5 is 20. Then 20 take away 1 is 19. 25 take away 6 is 19.');
  });

  it('the blank stage: while asked, the whole page is the same for 25 − 6 and 84 − 9 apart from the spoken words, so the hidden picture holds no answer', async () => {
    const page = async (a: number, b: number) => {
      const { root } = await open([sub(a, b, 'blank')]);
      await until(() => root.querySelector('.tens-ones-pad') !== null);
      await vi.advanceTimersByTimeAsync(3000);
      return pageMarkup(root.querySelector('.make-ten-mover')!);
    };
    expect(await page(25, 6)).toBe(await page(84, 9));
  });
});
