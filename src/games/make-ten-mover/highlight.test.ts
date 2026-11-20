// @vitest-environment happy-dom
// Rule book (docs/teaching/rules.md), held in this file: R49, R131: before a group moves, it is highlighted,
// then moved as one group (issue #48; owner decision, 2026-11-12: gold tiles under the group, the group
// raised a little, held 500 ms, then the move). The highlight shows only where the group's size is no
// longer asked, marks only what the move itself shows, and is never on a hidden picture.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { factsForSkill, type Fact, type SkillId } from '../../engine';
import { PAD_GUARD_MS } from '../../app/pad-guard';
import { HIGHLIGHT_EDGE, HIGHLIGHT_FILL, ONES_COLOUR, TENS_COLOUR } from '../../pictures/render';
import { GROUP_MOVE_MS, HIGHLIGHT_HOLD_MS, partSteps, present, presentSteps } from './present';
import { HOLD, MOVE, STAGES, STILL, afterMove, isHold, question, tiles, walkPages } from './highlight-test-support';

describe('every group move is highlighted, held still, then moved (R49, R131)', () => {
  it('one hold, 500 ms, then the 600 ms move: the only place the hold is set', () => {
    expect(HIGHLIGHT_HOLD_MS).toBe(500);
    expect(GROUP_MOVE_MS).toBe(600);
    const src = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'present.ts'), 'utf8');
    expect(src.match(/\b500\b/g)).toHaveLength(1);
  });

  it('the hold is longer than the pad guard’s window, so a double tap on the answer cannot land on the next pad after a move (with reduced motion it comes as the hold ends)', () => {
    expect(HIGHLIGHT_HOLD_MS).toBeGreaterThan(PAD_GUARD_MS);
  });

  it('adding by making ten (both ways, and across the next ten) and the shifted ten: the hold and the move between the parts, at the counters stage only', () => {
    const cases: [SkillId, Fact][] = [
      ['g1-add-across-10', { kind: 'add', a: 8, b: 6 }],
      ['g1-add-across-10-other-way', factsForSkill('g1-add-across-10-other-way')[0]!],
      ['g1-add-across-next-ten', factsForSkill('g1-add-across-next-ten')[0]!],
      ['g1-shift-a-ten', { kind: 'shift-ten', n: 47 }],
    ];
    for (const [skill, fact] of cases) {
      const q = question(skill, fact, 'counters');
      for (let part = 1; part < q.expected.length; part++) expect(partSteps(q, part), `${skill} ${part}`).toEqual(part === afterMove(q) ? [HOLD, MOVE] : []);
      for (const stage of STAGES.slice(1)) for (let part = 1; part < 4; part++) expect(partSteps(question(skill, fact, stage), part), `${skill} ${stage}`).toEqual([]);
      for (const stage of STAGES) expect(presentSteps(question(skill, fact, stage)), `${skill} ${stage}`).toEqual([]);
    }
  });

  it('taking away: after the tap, a hold before each group’s move (take to ten two, take from ten one, within 100 three); the missing part moves nothing, so nothing is highlighted', () => {
    const sub = (method: 'take-to-ten' | 'take-from-ten' | 'missing-part', skill: SkillId) => question(skill, { kind: 'subtract', total: 14, take: 6, method }, 'counters');
    expect(presentSteps(sub('take-to-ten', 'g1-subtract-across-10'))).toEqual([{ kind: 'tap' }, HOLD, MOVE, HOLD, MOVE]);
    expect(presentSteps(sub('take-from-ten', 'g1-subtract-from-ten'))).toEqual([{ kind: 'tap' }, HOLD, MOVE]);
    expect(presentSteps(sub('missing-part', 'g1-subtract-missing-part'))).toEqual([{ kind: 'tap' }]);
    expect(presentSteps(question('g1-subtract-within-100', { kind: 'subtract-across', a: 25, b: 6 }, 'counters'))).toEqual([{ kind: 'tap' }, HOLD, MOVE, HOLD, MOVE, HOLD, MOVE]);
  });

  it('five and five, the next ten and the missing part move nothing: no hold and never a tile, at any stage', () => {
    for (const skill of STILL)
      for (const fact of factsForSkill(skill).slice(0, 12))
        for (const stage of STAGES)
          for (const path of ['right', 'wrong'] as const) for (const { page } of walkPages(question(skill, fact, stage), 'practice', path)) expect(tiles(page), `${skill} ${stage}`).toEqual([]);
  }, 60_000);
});

describe('the highlight is gold square tiles under the group, far from the tens and ones colours, never a counter (R49, R131)', () => {
  it('the hub’s "look here" gold: the stylesheet’s --look-here is the tiles’ colour', () => {
    const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../../app/styles.css'), 'utf8');
    expect(css).toMatch(new RegExp(`--look-here:\\s*${HIGHLIGHT_FILL};`));
    expect(css).toMatch(/\.tile\.highlighted \{[^}]*var\(--look-here\)/);
  });

  it('the gold and its edge are far (over 70 in RGB) from the tens and ones colours', () => {
    const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const far = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]!));
    for (const c of [HIGHLIGHT_FILL, HIGHLIGHT_EDGE]) for (const k of [TENS_COLOUR, ONES_COLOUR]) expect(far(c, k), `${c} ${k}`).toBeGreaterThan(70);
  });

  it('8 + 6: after "2", the 2 stand on two gold squares where they are, raised; then they travel on them; then the total is asked with no tile', () => {
    const seen = walkPages(question('g1-add-across-10', { kind: 'add', a: 8, b: 6 }, 'counters'), 'practice', 'right');
    const held = seen.find((x) => isHold(x.state))!;
    const ts = tiles(held.page);
    expect(ts).toHaveLength(2);
    for (const t of ts) {
      expect(t.tagName.toLowerCase()).toBe('rect');
      expect(t.getAttribute('fill')).toBe(HIGHLIGHT_FILL);
      expect(Number(t.getAttribute('width'))).toBe(Number(t.getAttribute('height')));
    }
    expect(held.page.querySelector('.held')).not.toBeNull();
    expect(held.page.querySelector('.moving')).toBeNull();
    expect(present(held.state).prompt).toBeNull();
    expect(present(held.state).pad).toBeNull();
    const moving = seen[seen.indexOf(held) + 1]!;
    expect(moving.page.querySelectorAll('.moving [data-highlight]')).toHaveLength(2);
    const asked = seen[seen.indexOf(held) + 2]!;
    expect(asked.state.phase).toMatchObject({ kind: 'answer', part: 1 });
    expect(tiles(asked.page)).toEqual([]);
  });

  it('47: the small ten stands on one gold tile before it shifts, nothing crossed out yet; the crossing-out comes with the move', () => {
    const seen = walkPages(question('g1-shift-a-ten', { kind: 'shift-ten', n: 47 }, 'counters'), 'practice', 'right');
    const held = seen.find((x) => isHold(x.state))!;
    expect(tiles(held.page)).toHaveLength(1);
    expect(held.page.querySelector('.held [data-small-ten]')).not.toBeNull();
    expect(held.page.querySelector('[data-cross]')).toBeNull();
    const moving = seen[seen.indexOf(held) + 1]!;
    expect(moving.page.querySelector('[data-cross]')).not.toBeNull();
    expect(moving.page.querySelectorAll('.moving [data-highlight]')).toHaveLength(1);
  });

  it('25 − 6: the 5, then the small ten that comes down (one tile under it in the row), then the 1 from under the cover', () => {
    const seen = walkPages(question('g1-subtract-within-100', { kind: 'subtract-across', a: 25, b: 6 }, 'counters'), 'practice', 'right');
    const held = seen.filter((x) => isHold(x.state));
    expect(held.map((x) => tiles(x.page).length)).toEqual([5, 1, 1]);
    expect(held[1]!.page.querySelector('.held [data-small-ten]')).not.toBeNull();
  });
});

