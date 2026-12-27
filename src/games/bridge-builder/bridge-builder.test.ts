// @vitest-environment happy-dom
/** Bridge builder (docs/teaching/bridge-builder.md): what it shows and says, and the child's building. */
import { describe, expect, it } from 'vitest';
import { BRIDGE_RESULT, SKILLS, buildQuestion, factsForSkill, type Stage } from '../../engine';
import { begin, walk } from '../../test-support';
import { utteranceText } from '../../voice';
import type { GameControl } from '../registry';
import { attachBuilding, type Building } from './building';
import { bridgeBuilder, partSteps, present } from './index';

const q = (gap: number, stage: Stage = 'counters') => {
  const k = gap <= 10;
  return buildQuestion({ skill: k ? 'k-bridge-to-10' : 'g1-bridge-to-20', stage, fact: { kind: 'bridge', gap, most: k ? 2 : 3 }, flashMs: 1000 });
};
type Q = ReturnType<typeof q>;
const states = (question: Q, answers: number[]) => walk(begin(question, { game: 'bridge-builder', partSteps }), answers);
const at = (question: Q, answers: number[]) => states(question, answers).at(-1)!;
const said = (question: Q, answers: number[]) => utteranceText(bridgeBuilder.prompt(at(question, answers))!);
const decor = { cheer: (d: Document) => d.createElement('i'), wait: (d: Document) => d.createElement('b') };
const { fits, short, long, same } = BRIDGE_RESULT;

describe('what is said', () => {
  it('asks for a bridge, says it fits, asks for another way, and counts both at the end', () => {
    expect(said(q(8), [])).toBe('Can you use 2 planks to cross a gap of 8?');
    expect(said(q(14), [])).toBe('Can you use 2 or 3 planks to cross a gap of 14?');
    expect(states(q(8), [fits]).filter((s) => s.phase.kind === 'present').map((s) => utteranceText(bridgeBuilder.prompt(s)!))).toEqual(['It fits!']);
    expect(said(q(8), [fits])).toBe('Can you find another way to cross a gap of 8?');
    expect(said(q(8), [fits, fits])).toBe('2 ways to make 8.');
  });
  it('helps after a miss, then shows a way', () => {
    expect(said(q(8), [short])).toBe("Let's look together. The planks must be just as long as the gap. Can you use 2 planks to cross a gap of 8?");
    expect(said(q(8), [short, long])).toBe('5 and 3 make 8.');
    expect(said(q(14), [fits, same])).toBe("Let's look together. Use different planks, just as long as the gap. Can you find another way to cross a gap of 14?");
    expect(said(q(14), [fits, same, short])).toBe('Here is another way.');
  });
  it('an unhelped miss reveals nothing, in either part', () => {
    const missed = (answers: number[]) => present(walk(begin(q(8, 'numerals'), { game: 'bridge-builder', partSteps, kind: 'check' }), answers, { stopAt: ['moveOn'] }).at(-1)!);
    expect([missed([short]).mode, missed([short]).ways, missed([short]).laid]).toEqual(['still', 0, false]);
    expect([missed([fits, same]).mode, missed([fits, same]).ways, missed([fits, same]).laid]).toEqual(['still', 1, false]);
  });
  it('the first bridge stands crossed for a while, with reduced motion too, and says it fits only of the child’s', () => {
    expect(partSteps(q(8), 1)).toEqual([{ kind: 'wait', ms: 1600, still: true }]);
    const crossing = walk(begin(q(8), { game: 'bridge-builder', partSteps }), [short, long, fits], { stopAt: ['moveOn'] }).find((s) => s.phase.kind === 'present')!;
    expect([present(crossing).mode, present(crossing).prompt]).toEqual(['cross', null]);
  });
  it('presents every question of its skills', () => {
    for (const s of SKILLS.filter((x) => x.game === 'bridge-builder')) for (const stage of s.stages) for (const fact of factsForSkill(s.id)) expect(bridgeBuilder.canPresent(buildQuestion({ skill: s.id, stage, fact, flashMs: 1000 }))).toBe(true);
  });
});

describe('building', () => {
  let root: HTMLElement;
  let control: GameControl;
  const show = (question: Q, answers: number[] = [], kept?: unknown) => showState(at(question, answers), kept);
  const showState = (state: ReturnType<typeof at>, kept?: unknown) => {
    root = document.createElement('div');
    root.append(bridgeBuilder.render(document, state, decor));
    control = attachBuilding(root, kept)!;
  };
  const lay = (...planks: number[]) => planks.forEach((n) => root.querySelector<HTMLButtonElement>(`[data-lay="${n}"]`)!.click());
  const check = () => root.querySelector<HTMLButtonElement>('.br-check')!;
  const undo = () => root.querySelector<HTMLButtonElement>('[data-tool="undo"]')!;
  const made = () => control.kept() as Building;
  const drawn = () => [...root.querySelectorAll('[data-plank]')].map((g) => Number(g.textContent));
  const ways = () => [...root.querySelectorAll('[data-way]')].map((g) => g.textContent);

  it('Check answers with what the planks make, once there are two', () => {
    show(q(8));
    lay(5);
    expect(check().disabled).toBe(true);
    lay(2);
    expect([check().disabled, check().dataset.value]).toEqual([false, String(short)]);
    undo().click();
    lay(4);
    expect(check().dataset.value).toBe(String(long));
    undo().click();
    lay(3);
    expect([check().dataset.value, drawn()]).toEqual([String(fits), [5, 3]]);
  });
  it('stops at the most planks, and a tap on a laid plank takes it off', () => {
    show(q(14));
    lay(9, 3, 1, 6);
    expect(made().planks).toEqual([9, 3, 1]);
    root.querySelector('[data-plank="0"]')!.dispatchEvent(new Event('click', { bubbles: true }));
    expect(made().planks).toEqual([3, 1]);
  });
  it('gives nothing away before Check: the same keys for every gap, and no word or mark of whether it fits', () => {
    const keysOf = (gap: number) => (show(q(gap)), [...root.querySelectorAll('[data-lay]')].map((b) => b.textContent).join());
    expect(new Set([5, 7, 10].map(keysOf)).size).toBe(1);
    expect(keysOf(20)).toBe('1,2,3,4,5,6,7,8,9,10');
    show(q(8));
    lay(5, 2);
    expect(root.querySelector('[data-marks]')).not.toBeNull();
    expect(root.querySelector('[data-mark]')).toBeNull();
    show(q(8, 'numerals'));
    lay(5, 2);
    expect(root.querySelector('[data-marks]')).toBeNull();
  });
  it('keeps the planks through the help, laid over the gap with the miss picked out until they change', () => {
    show(q(8, 'numerals'));
    lay(5, 2);
    show(q(8, 'numerals'), [short], made());
    expect([drawn(), root.querySelector('[data-mark]')?.getAttribute('data-mark')]).toEqual([[5, 2], 'short']);
    undo().click();
    expect(root.querySelector('[data-mark]')).toBeNull();
    lay(2);
    expect(root.querySelector('[data-mark]')).toBeNull();
  });
  it('the first bridge stays written while another is built, and its planks turned round do not count', () => {
    show(q(8));
    lay(6, 2);
    const crossing = states(q(8), [fits]).find((s) => s.phase.kind === 'present')!;
    showState(crossing, made());
    expect(drawn()).toEqual([6, 2]);
    show(q(8), [fits], made());
    expect([ways(), drawn()]).toEqual([['6 + 2 = 8'], []]);
    lay(2, 6);
    expect(check().dataset.value).toBe(String(same));
    show(q(8), [fits, same], made());
    expect(ways()).toEqual(['6 + 2 = 8']);
    undo().click();
    undo().click();
    lay(4, 4);
    expect(check().dataset.value).toBe(String(fits));
    show(q(8), [fits, same, fits], made());
    expect([ways(), drawn()]).toEqual([['6 + 2 = 8', '4 + 4 = 8'], [4, 4]]);
  });
  it('shows a way of the game’s after two misses, and never the child’s own again', () => {
    show(q(8), [short, long], { ways: [], planks: [5, 4] } satisfies Building);
    expect(drawn()).toEqual([5, 3]);
    show(q(8), [fits, short, short], { ways: [[3, 5]], planks: [1, 1] } satisfies Building);
    expect(ways()).toHaveLength(2);
    expect(ways()[1]).not.toBe('5 + 3 = 8');
  });
  it('the character waits, and cheers as it crosses', () => {
    show(q(8));
    expect(root.querySelector('.br-walker > b')).not.toBeNull();
    show(q(8), [fits, fits], { ways: [[5, 3]], planks: [4, 4] } satisfies Building);
    expect(root.querySelector('.br-board[data-mode="cross"] .br-walker > i')).not.toBeNull();
  });
});
