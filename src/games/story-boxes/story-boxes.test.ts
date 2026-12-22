// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { SKILLS, STORY_BOX, buildQuestion, factsForSkill, storyNumbers, type Fact, type QuestionSpec, type SkillId, type Stage } from '../../engine';
import type { RunnerState } from '../../session';
import { begin, walk, type Script } from '../../test-support';
import { LINES, storyLines, lineText, utteranceText } from '../../voice';
import { canPresent, present } from './present';
import { renderStoryBoxes } from './view';

type StoryFact = Extract<Fact, { kind: 'story' }>;
const { part, total } = STORY_BOX;
const story = (kind: StoryFact['story'], a: number, b: number, unknown: StoryFact['unknown']): StoryFact => ({ kind: 'story', story: kind, a, b, unknown });
const q = (skill: SkillId, fact: StoryFact, stage: Stage = 'counters') => buildQuestion({ skill, stage, fact, flashMs: 1500 });
/** The runner after these taps, stopped right after the last. */
const at = (question: QuestionSpec, taps: Script & readonly number[], kind: 'practice' | 'check' = 'practice'): RunnerState => {
  const start = begin(question, { kind });
  return taps.length === 0 ? start : walk(start, taps, { settle: false }).at(-1)!;
};
const said = (s: RunnerState) => utteranceText(present(s).prompt!);
const render = (s: RunnerState) => renderStoryBoxes(document, present(s), { cheer: (d: Document) => d.createElement('span') });
const text = (f: StoryFact) => storyLines(f).map(lineText);
const boxes = (el: Element) => [...el.querySelectorAll('.sb-box .sb-num')].map((n) => n.textContent);

const change = story('come', 9, 5, 'change');
const OWN = SKILLS.filter((s) => s.game === 'story-boxes');

describe('the stories’ words', () => {
  it('tell each number in turn, with "some" for the one not given, and end with the question', () => {
    expect(text(change)).toEqual(['9 birds are in the tree.', 'Some more birds come.', 'Now there are 14 birds.', 'How many birds came?']);
    expect(text(story('leave', 9, 6, 'start'))).toEqual(['Some birds are in the tree.', '6 birds fly away.', 'Now 9 birds are left.', 'How many birds were there at first?']);
    expect(text(story('come', 3, 1, 'end'))).toEqual(['3 ducks are on the pond.', '1 more duck comes.', 'How many ducks are on the pond now?']);
    expect(text(story('together', 1, 3, 'end'))).toEqual(['There is 1 red shell.', 'There are 3 blue shells.', 'How many shells are there in all?']);
  });

  it('never say the unknown number before it is found, in any story', () => {
    for (const s of OWN) {
      for (const f of factsForSkill(s.id) as readonly StoryFact[]) {
        const known = storyNumbers(f).filter((x) => x.known).map((x) => x.value);
        expect(text(f).join(' ').match(/\d+/g)!.map(Number), JSON.stringify(f)).toEqual(known);
      }
    }
  });
});

describe('Story boxes: placing the numbers', () => {
  it('asks each number as its sentence is told, then the number the story does not give', () => {
    const x = q('g1-story-change', change);
    expect(said(at(x, []))).toBe('9 birds are in the tree. Is 9 a part, or the total?');
    expect(said(at(x, [part]))).toBe('Some more birds come. Is that a part, or the total?');
    expect(said(at(x, [part, part]))).toBe('Now there are 14 birds. Is 14 a part, or the total?');
    expect(said(at(x, [part, part, total]))).toBe('How many birds came?');
    expect(present(at(x, [part, part, total])).pad).toEqual({ min: 0, max: 20 });
  });

  it('a wrong box is helped with what the number stands for; a second one shows the box', () => {
    const x = q('g1-story-change', change);
    expect(said(at(x, [total]))).toBe("Let's look together. 9 birds are in the tree. That is only some of them. Is 9 a part, or the total?");
    const shown = at(x, [total, total]);
    expect(said(shown)).toBe("It's a part.");
    expect([...render(shown).querySelectorAll('.sb-box.shown')].map((b) => b.className)).toEqual(['sb-box part known shown']);
    expect([...render(at(x, [part, part, part, part])).querySelectorAll('.sb-box.shown')].map((b) => b.className)).toEqual(['sb-box total known shown']);
    expect(said(at(x, [part, part, part]))).toBe("Let's look together. Now there are 14 birds. That is all of them. Is 14 a part, or the total?");
  });

  it('the same two keys answer for every number of every story, whatever is full, so nothing gives its box away', () => {
    for (const x of [q('g1-story-change', change), q('k-story-to-10', story('leave', 5, 4, 'end'))]) {
      const right = x.expected;
      for (const n of [0, 1, 2]) {
        const keys = [...render(at(x, right.slice(0, n))).querySelectorAll<HTMLButtonElement>('.num-btn:not(:disabled)')];
        expect(keys.map((k) => [k.dataset.value, k.getAttribute('aria-label')])).toEqual([[String(total), 'The total'], [String(part), 'A part']]);
      }
      expect(render(at(x, right.slice(0, 3))).querySelectorAll('.sb-key.num-btn')).toHaveLength(0);
    }
  });

  it('the total is drawn as one box over the two parts, and a check looks as practice does', () => {
    const x = q('g1-story-change', change);
    expect([...render(at(x, [])).querySelectorAll('.sb-label')].map((l) => l.textContent)).toEqual(['total', 'part', 'part']);
    for (const taps of [[], [part], [part, part, total]]) expect(render(at(x, taps, 'check')).outerHTML).toBe(render(at(x, taps)).outerHTML);
  });
});

describe('Story boxes: the missing number', () => {
  const x = q('g1-story-change', change, 'numerals');
  const placed = [part, part, total];

  it('numerals alone at the numerals stage; the help brings the counters, the known part hollow in the total', () => {
    expect(render(at(x, placed)).querySelectorAll('[data-cell]')).toHaveLength(0);
    const helped = render(at(x, [...placed, 4]));
    expect(helped.querySelectorAll('.sb-box.total [data-cell="outlined"]')).toHaveLength(9);
    expect(helped.querySelectorAll('.sb-box.total [data-cell="ones"]')).toHaveLength(5);
    expect(boxes(helped)).toEqual(['14', '9', '?']);
  });

  it('found, or shown after a second miss, it stands in its box with both equations', () => {
    const done = present(at(x, [...placed, 5]));
    expect(done.equations.map((e) => e.map((t) => (t.kind === 'num' ? t.value : t.kind === 'op' ? t.text : '☐')).join(' '))).toEqual(['14 − 9 = 5', '9 + 5 = 14']);
    expect(utteranceText(done.prompt!)).toBe('14 take away 9 is 5.');
    const shown = at(x, [...placed, 4, 4]);
    expect(said(shown)).toBe("It's 5. 14 take away 9 is 5.");
    expect(boxes(render(shown))).toEqual(['14', '9', '5']);
    expect(present(at(q('k-story-to-5', story('come', 3, 2, 'end')), [part, part, total, 5])).equations).toHaveLength(1);
  });

  it('the celebration draws the first equation on its card and any second one beside it', () => {
    const drawn = (question: QuestionSpec, last: number) => {
      const slot = render(at(question, [...question.expected.slice(0, 3), last])).querySelector('.sb-slot')!;
      return { card: slot.querySelectorAll('.celebrate').length, maths: slot.querySelector('.celebrate .maths')!.textContent, beside: [...slot.querySelectorAll('.sb-eq')].map((e) => e.textContent) };
    };
    expect(drawn(x, 5)).toEqual({ card: 1, maths: '14−9=5', beside: ['9+5=14'] });
    expect(drawn(q('k-story-to-5', story('come', 3, 2, 'end')), 5)).toEqual({ card: 1, maths: '3+2=5', beside: [] });
  });

  it('a total found is said with its parts in the order the card writes them, in every story', () => {
    const y = q('g1-story-start', story('leave', 9, 8, 'start'));
    const done = present(at(y, y.expected));
    expect(done.celebration!.map((t) => (t.kind === 'num' ? t.value : t.kind === 'op' ? t.text : '☐')).join(' ')).toBe('8 + 9 = 17');
    expect(utteranceText(done.prompt!)).toBe('8 and 9 make 17.');
    for (const s of OWN) {
      for (const fact of factsForSkill(s.id) as readonly StoryFact[]) {
        const z = q(s.id, fact);
        const p = present(at(z, z.expected));
        const written = p.celebration!.flatMap((t) => (t.kind === 'num' ? [t.value] : []));
        expect(utteranceText(p.prompt!).match(/\d+/g)!.map(Number), z.itemKey).toEqual(written);
      }
    }
  });

  it('a check missed moves on without help and without giving anything away', () => {
    const number = at(x, [...placed, 4], 'check');
    expect(said(number)).toBe(utteranceText([LINES.nextOne()]));
    expect(boxes(render(number))).toEqual(['14', '9', '?']);
    expect(present(number).equations).toEqual([]);
    const box = at(x, [total], 'check');
    expect(boxes(render(box))).toEqual(['', '', '']);
    expect(render(box).querySelectorAll('.sb-box.shown')).toHaveLength(0);
  });

  it('is never on the page before it is answered, in any story of any skill', () => {
    for (const s of OWN) {
      for (const stage of s.stages) {
        for (const fact of factsForSkill(s.id) as readonly StoryFact[]) {
          const y = q(s.id, fact, stage);
          const el = render(at(y, y.expected.slice(0, 3)));
          expect(boxes(el).filter((n) => n === '?'), y.itemKey).toHaveLength(1);
          expect(el.querySelector('.sb-box.unknown svg')!.children, y.itemKey).toHaveLength(0);
        }
      }
    }
  });

  it('refuses a question whose answers it would not say', () => {
    expect(canPresent(x)).toBe(true);
    expect(canPresent({ ...x, expected: [part, part, total, 9] })).toBe(false);
    expect(canPresent({ ...x, expected: [part, total, part, 5] })).toBe(false);
  });
});
