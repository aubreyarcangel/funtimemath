// @vitest-environment happy-dom
// A phone turned during a question (issue #105): the question on screen is drawn again in the arrangement the
// screen now asks for (src/games/shared/arrangement.ts), but never in the middle of a move or a flash: then it
// waits for the next state. Nothing is said again, no answer is lost, and a half-made pick on the tens and ones
// pad is kept.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildQuestion, createMemoryStorage, deserialize, serialize, type QuestionSpec } from '../engine';
import { fakeScreen, type FakeScreen } from '../games/shared/screen-test-support';
import { stagesAt } from '../test-support';
import { click, mountApp, padButton, planOf, questionStep, sparkleWithMakeTen } from './test-support';

const NOW = new Date(2026, 10, 15, 10).getTime();
const UPRIGHT_SAFARI = [393, 659] as const;
const UPRIGHT_HOME = [393, 852] as const;
const SIDEWAYS = [852, 393] as const;
const GAME = 'make-ten-mover';

/** The picture panel's arrangement, from its classes: wide, stacked, or rows. */
function arrangement(root: HTMLElement, selector = '.picture:not(.room)'): string {
  const panel = root.querySelector(selector);
  if (!panel) throw new Error(`no ${selector}`);
  return panel.classList.contains('rows') ? 'rows' : panel.classList.contains('stacked') ? 'stacked' : 'wide';
}
async function until(cond: () => boolean, limit = 10_000): Promise<void> {
  for (let t = 0; t < limit; t++) {
    if (cond()) return;
    await vi.advanceTimersByTimeAsync(1);
  }
  throw new Error('never happened');
}
const tensKey = (root: HTMLElement, row: 'tens' | 'ones', v: number) => root.querySelector<HTMLElement>(`.tens-ones-pad [data-row="${row}"][data-key="${v}"]`);
const picked = (root: HTMLElement) => [...root.querySelectorAll('.tens-ones-pad [aria-pressed="true"]')].map((b) => `${b.getAttribute('data-row')}:${b.getAttribute('data-key')}`);

describe('turning the phone during a question', () => {
  let screen: FakeScreen;
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    screen.restore();
    vi.useRealTimers();
  });

  /** Make-ten mover on these questions, the screen at `size` from before the app starts. */
  async function makeTenMover(questions: QuestionSpec[], size: readonly [number, number]) {
    screen = fakeScreen(window, size[0], size[1]);
    const storage = createMemoryStorage();
    let state = deserialize(sparkleWithMakeTen());
    for (const skill of ['g1-next-ten', 'g1-add-across-next-ten', 'g1-subtract-across-10'] as const) state = stagesAt(state, skill, { kind: 'open' }, NOW, ['counters']);
    storage.setItem('funtimemath:profile:sparkle', serialize(state));
    const app = mountApp({ storage, lineMs: 400, reducedMotion: false, games: ['flash-frame', 'bond-builder', GAME], plan: () => ({ game: GAME, steps: questions.map((q) => questionStep(q, 'practice')) }) });
    click(app.root.querySelector('.card.sparkle'));
    await vi.advanceTimersByTimeAsync(3000);
    const before = app.speech.log.length;
    click(app.root.querySelector(`.tile[data-game="${GAME}"]`));
    const said = () => app.speech.log.slice(before).map((l) => l.text).filter((t) => t !== '');
    return { ...app, said };
  }

  it('while a question is asked: drawn again at once in the new arrangement, and back; nothing said again, the answer still taken', async () => {
    const q = buildQuestion({ skill: 'g1-subtract-across-10', stage: 'counters', fact: { kind: 'subtract', total: 14, take: 6, method: 'take-to-ten' }, flashMs: 3000 });
    const { root, said } = await makeTenMover([q], SIDEWAYS);
    await until(() => root.querySelector('[data-present]') !== null);
    await vi.advanceTimersByTimeAsync(2000);
    click(root.querySelector('[data-present]'));
    await until(() => padButton(root, 8) !== null);
    await vi.advanceTimersByTimeAsync(3000);
    expect(arrangement(root)).toBe('wide');
    const lines = said();
    screen.turn(...UPRIGHT_SAFARI);
    expect(arrangement(root)).toBe('stacked');
    expect(root.querySelector('.picture.take-across-ten svg')!.getAttribute('viewBox')).not.toBe('0 0 1056 456');
    screen.turn(...SIDEWAYS);
    expect(arrangement(root)).toBe('wide');
    screen.turn(...UPRIGHT_HOME);
    expect(arrangement(root)).toBe('stacked');
    await vi.advanceTimersByTimeAsync(2000);
    expect(said()).toEqual(lines);
    click(padButton(root, 8));
    await until(() => root.querySelector('.celebrate') !== null);
    expect(arrangement(root)).toBe('stacked');
  });

  it('during a move: the picture is left as it is, the move runs to its end, and the next state is drawn in the new arrangement; a half-made pick is kept', async () => {
    const q = buildQuestion({ skill: 'g1-add-across-next-ten', stage: 'counters', fact: { kind: 'add-across', a: 87, b: 7 }, flashMs: 3000 });
    const { root, said } = await makeTenMover([q], UPRIGHT_SAFARI);
    await until(() => padButton(root, 3) !== null);
    await vi.advanceTimersByTimeAsync(1500);
    // Within 100 with a second place, upright in Safari (under 700 px tall): rows.
    expect(arrangement(root)).toBe('rows');
    click(padButton(root, 3));
    const moving = () => root.querySelector('.make-ten .moving, .make-ten .held') !== null;
    expect(moving()).toBe(true);
    const during = root.querySelector('.picture.make-ten')!;
    const markup = during.outerHTML;
    screen.turn(...UPRIGHT_HOME);
    // The same element, untouched: nothing restarted.
    expect(root.querySelector('.picture.make-ten')).toBe(during);
    expect(during.outerHTML).toBe(markup);
    screen.turn(...SIDEWAYS);
    expect(root.querySelector('.picture.make-ten')).toBe(during);
    // The move ends as it would have; the next state is drawn sideways: wide.
    await until(() => root.querySelector('.tens-ones-pad:not(.off)') !== null);
    expect(arrangement(root)).toBe('wide');
    // A half-made pick, then the phone turned upright: drawn again stacked (Home Screen, 852 tall), the pick kept.
    click(tensKey(root, 'tens', 90));
    expect(picked(root)).toEqual(['tens:90']);
    const lines = said();
    screen.turn(...UPRIGHT_HOME);
    expect(arrangement(root)).toBe('stacked');
    expect(picked(root)).toEqual(['tens:90']);
    expect(root.querySelector('.tens-ones-readout')!.textContent).toContain('90');
    screen.turn(...UPRIGHT_SAFARI);
    expect(arrangement(root)).toBe('rows');
    expect(picked(root)).toEqual(['tens:90']);
    await vi.advanceTimersByTimeAsync(1000);
    expect(said()).toEqual(lines);
    click(tensKey(root, 'ones', 4));
    await until(() => root.querySelector('.celebrate') !== null);
  });

  it('during a flash: the picture is left as it is and the flash keeps its time; the next state is drawn in the new arrangement', async () => {
    screen = fakeScreen(window, ...SIDEWAYS);
    const FLASH_MS = 3000;
    const teen = buildQuestion({ skill: 'k-teens', stage: 'counters', fact: { kind: 'teen', ones: 4 }, flashMs: FLASH_MS });
    const app = mountApp({ lineMs: 300, plan: () => planOf(questionStep(teen, 'practice')) });
    click(app.root.querySelector('.card.rex'));
    await vi.advanceTimersByTimeAsync(2000);
    click(app.root.querySelector('.tile'));
    const shown = () => app.root.querySelector('[data-counters]')?.getAttribute('visibility') === 'visible';
    await until(shown);
    const startedAt = Date.now();
    expect(arrangement(app.root)).toBe('wide');
    const during = app.root.querySelector('.ff-stage > .picture')!;
    await vi.advanceTimersByTimeAsync(1000);
    screen.turn(...UPRIGHT_SAFARI);
    expect(app.root.querySelector('.ff-stage > .picture')).toBe(during);
    expect(arrangement(app.root)).toBe('wide');
    await until(() => !shown());
    // Seen for its whole time, not restarted by the turn.
    expect(Date.now() - startedAt).toBeGreaterThanOrEqual(FLASH_MS);
    expect(Date.now() - startedAt).toBeLessThan(FLASH_MS + 200);
    expect(arrangement(app.root)).toBe('stacked');
  });

  it('a turn that changes no arrangement redraws nothing: a window, not a phone upright, crossing 700 px tall, and back', async () => {
    const q = buildQuestion({ skill: 'g1-subtract-across-10', stage: 'counters', fact: { kind: 'subtract', total: 14, take: 6, method: 'take-to-ten' }, flashMs: 3000 });
    const SIZES: readonly (readonly [readonly [number, number], readonly [number, number]])[] = [[[1024, 768], [1024, 690]], [[1024, 690], [1024, 768]], [SIDEWAYS, [852, 720]]];
    for (const [from, to] of SIZES) {
      const { root, said } = await makeTenMover([q], from);
      await until(() => root.querySelector('[data-present]') !== null);
      await vi.advanceTimersByTimeAsync(2000);
      click(root.querySelector('[data-present]'));
      await until(() => padButton(root, 8) !== null);
      await vi.advanceTimersByTimeAsync(3000);
      const before = arrangement(root);
      const panel = root.querySelector('.picture:not(.room)')!;
      const lines = said();
      screen.turn(to[0], to[1]);
      // The same element: not drawn again, so no entry animation plays again.
      expect(root.querySelector('.picture:not(.room)'), `${from.join('×')} to ${to.join('×')}`).toBe(panel);
      screen.turn(from[0], from[1]);
      expect(root.querySelector('.picture:not(.room)')).toBe(panel);
      expect(arrangement(root)).toBe(before);
      await vi.advanceTimersByTimeAsync(1000);
      expect(said()).toEqual(lines);
      screen.restore();
    }
  });

  it('once the session is left, a turn changes nothing on the screen shown, nor draws the session left again', async () => {
    const q = buildQuestion({ skill: 'g1-subtract-across-10', stage: 'counters', fact: { kind: 'subtract', total: 14, take: 6, method: 'take-to-ten' }, flashMs: 3000 });
    const { root } = await makeTenMover([q], UPRIGHT_SAFARI);
    await until(() => root.querySelector('[data-present]') !== null);
    await vi.advanceTimersByTimeAsync(2000);
    click(root.querySelector('[data-present]'));
    await until(() => padButton(root, 8) !== null);
    // Back to the hub: a turn there redraws nothing of a session, on the screen or in the session left.
    const session = root.querySelector('.session')!;
    const picture = session.querySelector('.picture:not(.room)')!;
    const left = session.outerHTML;
    click(root.querySelector('.topbar .icon-btn'));
    await vi.advanceTimersByTimeAsync(100);
    expect(session.isConnected).toBe(false);
    const hub = root.outerHTML;
    screen.turn(...SIDEWAYS);
    await vi.advanceTimersByTimeAsync(100);
    expect(root.querySelector('.session')).toBeNull();
    expect(root.outerHTML).toBe(hub);
    // The session left is not drawn again, even out of sight.
    expect(session.querySelector('.picture:not(.room)')).toBe(picture);
    expect(session.outerHTML).toBe(left);
  });
});
