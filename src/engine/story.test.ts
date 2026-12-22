import { describe, expect, it } from 'vitest';
import { STORY_BOX, buildQuestion, factsForSkill, storyNumbers, type Fact } from './items';
import { SKILLS, getSkill, type SkillId } from './skills';

const { part, total } = STORY_BOX;
type Story = Extract<Fact, { kind: 'story' }>;
const stories = (skill: SkillId) => factsForSkill(skill) as readonly Story[];
const expected = (skill: SkillId, fact: Story, stage: 'counters' | 'numerals' = 'counters') => buildQuestion({ skill, stage, fact, flashMs: 1500 }).expected;

describe('story problems (docs/teaching/story-boxes.md)', () => {
  it('five skills, at the counters and numerals stages, none with a speed stage', () => {
    const own = SKILLS.filter((s) => s.game === 'story-boxes');
    expect(own.map((s) => s.id)).toEqual(['k-story-to-5', 'k-story-to-10', 'g1-story-to-20', 'g1-story-change', 'g1-story-start']);
    for (const s of own) expect([s.stages, s.speed], s.id).toEqual([['counters', 'numerals'], false]);
  });

  it('kindergarten has only the end unknown, within 5 and then 6 to 10; grade 1 stays within 20 (R96, R102, R103)', () => {
    const range = (id: SkillId) => [Math.min(...stories(id).map((f) => f.a + f.b)), Math.max(...stories(id).map((f) => f.a + f.b))];
    expect(range('k-story-to-5')).toEqual([2, 5]);
    expect(range('k-story-to-10')).toEqual([6, 10]);
    for (const id of ['g1-story-to-20', 'g1-story-change', 'g1-story-start'] as const) expect(range(id), id).toEqual([11, 18]);
    const unknowns = (id: SkillId) => [...new Set(stories(id).map((f) => f.unknown))];
    expect(['k-story-to-5', 'k-story-to-10', 'g1-story-to-20', 'g1-story-change', 'g1-story-start'].map((id) => unknowns(id as SkillId))).toEqual([['end'], ['end'], ['end'], ['change'], ['start']]);
  });

  it('asks the end, then the change, then the start: each skill waits for the one before', () => {
    expect(getSkill('g1-story-change').prerequisites).toEqual(['g1-story-to-20']);
    expect(getSkill('g1-story-start').prerequisites).toEqual(['g1-story-change']);
  });

  it('two groups put together are asked only for the total', () => {
    for (const id of ['g1-story-change', 'g1-story-start'] as const) expect(stories(id).some((f) => f.story === 'together'), id).toBe(false);
  });

  it('tells the numbers in the story’s order, each in its box, then asks the one it does not give', () => {
    const come = (unknown: Story['unknown']): Story => ({ kind: 'story', story: 'come', a: 9, b: 5, unknown });
    const leave = (unknown: Story['unknown']): Story => ({ kind: 'story', story: 'leave', a: 6, b: 9, unknown });
    expect(storyNumbers(come('change')).map((x) => [x.value, x.known])).toEqual([[9, true], [5, false], [14, true]]);
    expect(storyNumbers(leave('start')).map((x) => [x.value, x.known])).toEqual([[15, false], [9, true], [6, true]]);
    expect(expected('g1-story-to-20', come('end'))).toEqual([part, part, total, 14]);
    expect(expected('g1-story-change', come('change'))).toEqual([part, part, total, 5]);
    expect(expected('g1-story-start', come('start'))).toEqual([part, part, total, 9]);
    expect(expected('g1-story-to-20', leave('end'))).toEqual([total, part, part, 6]);
    expect(expected('g1-story-change', leave('change'))).toEqual([total, part, part, 9]);
    expect(expected('g1-story-start', leave('start'), 'numerals')).toEqual([total, part, part, 15]);
  });

  it('every story has two parts and one total, exactly one number unknown, and a key of its own', () => {
    for (const s of SKILLS.filter((x) => x.game === 'story-boxes')) {
      const keys = stories(s.id).map((fact) => buildQuestion({ skill: s.id, stage: 'counters', fact, flashMs: 1500 }).itemKey);
      expect(new Set(keys).size, s.id).toBe(keys.length);
      for (const f of stories(s.id)) {
        const told = storyNumbers(f);
        expect(told.filter((x) => !x.known)).toHaveLength(1);
        const sum = told.filter((x) => x.box === part).reduce((n, x) => n + x.value, 0);
        expect(told.filter((x) => x.box === total).map((x) => x.value)).toEqual([sum]);
      }
    }
  });
});
