// @vitest-environment happy-dom
// The tiger's acts that are not the flight (docs/app/79-the-tigers-acts.md), with a fake flight: happy-dom draws no 3D.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createChildState, createMemoryStorage, serialize, type PlanStep } from '../engine';
import { CONSTELLATIONS } from '../rewards';
import { click, fakeFlight, mountApp, padButton, planOf, questionStep, seeQuestion } from './test-support';

const BREAK: PlanStep = { type: 'playBreak' };
const plan = () => planOf(questionStep(seeQuestion({ count: 3, flashMs: null })), BREAK, questionStep(seeQuestion({ count: 1, flashMs: null })));

const until = async (cond: () => boolean) => {
  for (let t = 0; t < 30_000; t += 20) {
    if (cond()) return;
    await vi.advanceTimersByTimeAsync(20);
  }
  throw new Error('never happened');
};
async function answer(root: HTMLElement, values: readonly number[]) {
  for (const v of values) {
    await until(() => padButton(root, v) !== null);
    click(padButton(root, v));
  }
}
const isShown = (el: Element | null) => el !== null && !el.classList.contains('hidden');
const constellations = (s: ReturnType<typeof createMemoryStorage>): string[] => JSON.parse(s.getItem('funtimemath:collection:rex') ?? '{}').constellations ?? [];

/** Plays Rex, who has finished this many sessions, through the run-up to the tiger's act. */
async function toAct(finished: number) {
  const f = fakeFlight();
  const storage = createMemoryStorage();
  storage.setItem('funtimemath:profile:rex', serialize({ ...createChildState('rex', 'K'), sessionsFinished: finished }));
  const app = mountApp({ plan, flight: f.load, storage });
  click(app.root.querySelector('.card.rex'));
  await vi.advanceTimersByTimeAsync(3000);
  click(app.root.querySelector('.tile'));
  await answer(app.root, [3, 2]);
  await until(() => f.runs.length === 1);
  f.runs[0]!.end();
  const go = () => app.root.querySelector<HTMLElement>('.play-break .continue');
  await until(() => isShown(go()));
  const atBreak = app.speech.texts().at(-1);
  click(go());
  await answer(app.root, [1, 4]);
  await until(() => f.runs.length === 2);
  return { ...app, storage, run: f.runs[1]!, atBreak };
}

describe("the tiger's other acts", () => {
  beforeEach(() => void vi.useFakeTimers({ now: new Date(2026, 10, 16, 10) }));
  afterEach(() => void vi.useRealTimers());

  it.each([
    [1, 'starTracks', ['Slide your finger to the glowing star!']],
    [2, 'cloudPounce', ['Stars are hiding! Tap a cloud to pounce!']],
    [3, 'moonDance', ['Tap the stones to make a dance!']],
  ])('after %i finished sessions it is %s: the play break keeps it a surprise, and what to do is said and said again', async (n, act, how) => {
    const { root, speech, run, atBreak } = await toAct(n);
    expect(atBreak).toBe('Finish the questions to see what the tiger does next!');
    expect(run).toMatchObject({ act, part: 'whole' });
    expect(root.querySelector('.flight-view')?.getAttribute('data-act')).toBe(act);
    run.hooks!.flying!();
    await vi.advanceTimersByTimeAsync(2000);
    expect(speech.texts().slice(-how.length).join(' ')).toBe(how.join(' '));
    const before = speech.texts().length;
    click(root.querySelector('.repeat'));
    await vi.advanceTimersByTimeAsync(2000);
    expect(speech.texts().slice(before).join(' ')).toBe(how.join(' '));
  });

  it("draws the session's own constellation, already kept; the act's end says its name, and the rest card does not again", async () => {
    const { root, speech, run, storage } = await toAct(2);
    const [id] = constellations(storage);
    const star = CONSTELLATIONS.find((c) => c.id === id)!;
    expect(run.hooks!.stars!.strokes).toEqual(star.strokes);
    const picture = run.hooks!.stars!.picture('left');
    expect(root.querySelector('.flight-view .act-picture')).not.toBeNull();
    picture.snap();
    await vi.advanceTimersByTimeAsync(1500);
    const said = () => speech.texts().filter((t) => t.startsWith('Your stars made'));
    expect(said()).toHaveLength(1);
    run.end();
    await until(() => isShown(root.querySelector('.rest-actions')));
    expect(said()).toHaveLength(1);
    expect(constellations(storage)).toEqual([id]);
  });

  it('an act that fails before its picture is made leaves the constellation to the rest card, and nothing is lost', async () => {
    const { root, speech, run, storage } = await toAct(3);
    run.end('failed');
    await until(() => isShown(root.querySelector('.rest-actions')));
    expect(speech.texts().filter((t) => t.startsWith('Your stars made'))).toHaveLength(1);
    expect(constellations(storage)).toHaveLength(1);
  });

  it('left with the home button, it stops, says nothing more, and the constellation is kept', async () => {
    const { root, speech, run, storage } = await toAct(1);
    const picture = run.hooks!.stars!.picture('left');
    click(root.querySelector('.screen.flight .topbar .icon-btn'));
    await vi.advanceTimersByTimeAsync(3000);
    const before = speech.texts().length;
    picture.snap();
    run.hooks!.flying!();
    run.hooks!.watching!();
    await vi.advanceTimersByTimeAsync(2000);
    expect(speech.texts()).toHaveLength(before);
    expect(constellations(storage)).toHaveLength(1);
  });

  it('Moon dance says when to watch, and the repeat button then says that', async () => {
    const { root, speech, run } = await toAct(3);
    run.hooks!.flying!();
    await vi.advanceTimersByTimeAsync(1000);
    run.hooks!.watching!();
    await vi.advanceTimersByTimeAsync(1000);
    expect(speech.texts().at(-1)).toBe('Now watch your dance!');
    const before = speech.texts().length;
    click(root.querySelector('.repeat'));
    await vi.advanceTimersByTimeAsync(1000);
    expect(speech.texts().slice(before)).toEqual(['Now watch your dance!']);
  });
});
