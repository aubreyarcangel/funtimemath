import { describe, expect, it } from 'vitest';
import { SKILLS, buildQuestion, factsForSkill, type GameId } from '../engine';
import { ONES_COLOUR, TENS_COLOUR } from '../pictures';
import { BUILT_GAMES, GAME_MODULES, IN_PROGRESS_GAMES, gameModule } from './registry';

/** Every question the engine can build for a game's skills: each fact at each stage. */
function questions(game: GameId) {
  return SKILLS.filter((s) => s.game === game).flatMap((s) =>
    s.stages.flatMap((stage) => factsForSkill(s.id).map((fact) => buildQuestion({ skill: s.id, stage, fact, flashMs: 1500 }))),
  );
}

describe('game registry', () => {
  it('a built game can present every question of every one of its skills, so a child only reaches games that are whole', () => {
    expect(BUILT_GAMES).toEqual(['flash-frame', 'bond-builder', 'make-ten-mover', 'match-maker']);
    for (const id of BUILT_GAMES) {
      const mod = gameModule(id)!;
      const all = questions(id);
      expect(all.length, id).toBeGreaterThan(0);
      const missed = all.filter((q) => !mod.canPresent(q)).map((q) => `${q.skill}/${q.stage} ${q.itemKey}`);
      expect(missed, id).toEqual([]);
    }
  });

  it('a game still being built has a module but is not built: Steady scale and Many ways are, and every module is one or the other', () => {
    expect(IN_PROGRESS_GAMES).toEqual(['steady-scale', 'many-ways']);
    for (const g of GAME_MODULES) expect(BUILT_GAMES.includes(g.id) !== IN_PROGRESS_GAMES.includes(g.id), g.id).toBe(true);
  });

  it('Steady scale and Many ways, still being built, present no question yet, though the engine has every one of their questions', () => {
    for (const id of IN_PROGRESS_GAMES) {
      const all = questions(id);
      expect(all.length, id).toBeGreaterThan(0);
      expect(all.filter((q) => gameModule(id)!.canPresent(q)), id).toEqual([]);
    }
    expect(SKILLS.filter((s) => s.game === 'steady-scale').map((s) => [s.id, s.grade])).toEqual([['k-balance-to-5', 'K'], ['k-balance-to-10', 'K'], ['g1-balance-to-20', '1']]);
    expect(SKILLS.filter((s) => s.game === 'many-ways').map((s) => [s.id, s.grade])).toEqual([['k-forms-to-5', 'K'], ['k-forms-to-10', 'K'], ['k-forms-teens', 'K']]);
  });

  it('Make-ten mover presents all its skills: adding across 10 all three ways, subtracting across 10 by each method in turn, the next ten, adding across it, shifting a ten and subtracting within 100', () => {
    const mod = gameModule('make-ten-mover')!;
    const skills = SKILLS.filter((s) => s.game === 'make-ten-mover').map((s) => s.id);
    expect(skills).toEqual(['g1-add-across-10', 'g1-subtract-across-10', 'g1-subtract-from-ten', 'g1-subtract-missing-part', 'g1-next-ten', 'g1-add-across-next-ten', 'g1-shift-a-ten', 'g1-subtract-within-100', 'g1-add-across-10-other-way', 'g1-add-across-10-five-and-five']);
    for (const skill of skills) {
      const all = questions('make-ten-mover').filter((q) => q.skill === skill);
      expect(all.length, skill).toBeGreaterThan(0);
      expect(all.every((q) => mod.canPresent(q)), skill).toBe(true);
    }
  });

  it('Make-ten mover’s skills are all grade 1, so it never opens for a kindergarten profile', () => {
    for (const s of SKILLS.filter((s) => s.game === 'make-ten-mover')) expect(s.grade, s.id).toBe('1');
  });

  it('Match maker presents all three comparing skills; two are kindergarten, so it opens for Rex too', () => {
    const skills = SKILLS.filter((s) => s.game === 'match-maker');
    expect(skills.map((s) => [s.id, s.grade])).toEqual([['k-compare-to-5', 'K'], ['k-compare-to-10', 'K'], ['g1-compare-to-20', '1']]);
    const mod = gameModule('match-maker')!;
    expect(questions('match-maker').every((q) => mod.canPresent(q))).toBe(true);
  });

  it('every module has its own id', () => {
    expect(new Set(GAME_MODULES.map((g) => g.id)).size).toBe(GAME_MODULES.length);
  });
});

describe('each game’s own colour', () => {
  const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const hue = (hex: string) => {
    const [r, g, b] = channels(hex) as [number, number, number];
    const max = Math.max(r, g, b);
    const d = max - Math.min(r, g, b);
    const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return (h * 60 + 360) % 360;
  };
  const hueGap = (a: string, b: string) => {
    const d = Math.abs(hue(a) - hue(b));
    return Math.min(d, 360 - d);
  };
  /** WCAG relative luminance and contrast ratio. */
  const luminance = (hex: string) => {
    const [r, g, b] = channels(hex).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a: string, b: string) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
    return (hi + 0.05) / (lo + 0.05);
  };

  it('every game has one: a sky for its hub tile and an ink for its name, and no two games share a sky', () => {
    for (const g of GAME_MODULES) {
      expect(g.colour.sky, g.id).toMatch(/^#[0-9a-f]{6}$/);
      expect(g.colour.ink, g.id).toMatch(/^#[0-9a-f]{6}$/);
    }
    const skies = GAME_MODULES.map((g) => g.colour.sky);
    expect(new Set(skies).size).toBe(skies.length);
    // Four games: four hues well apart (orange, pink, blue, green), so colour alone already tells them apart.
    for (const [i, a] of GAME_MODULES.entries()) {
      for (const b of GAME_MODULES.slice(i + 1)) expect(hueGap(a.colour.sky, b.colour.sky), `${a.id} / ${b.id}`).toBeGreaterThanOrEqual(45);
    }
  });

  it('keeps its sky clear of the tens and ones colours, as the profile colours are', () => {
    for (const g of GAME_MODULES) {
      expect(hueGap(g.colour.sky, TENS_COLOUR), g.id).toBeGreaterThanOrEqual(40);
      expect(hueGap(g.colour.sky, ONES_COLOUR), g.id).toBeGreaterThanOrEqual(40);
    }
  });

  it('writes its name in an ink that reads on the white name pill (at least 7:1) and is its own hue', () => {
    for (const g of GAME_MODULES) {
      expect(contrast(g.colour.ink, '#ffffff'), g.id).toBeGreaterThanOrEqual(7);
      expect(hueGap(g.colour.ink, g.colour.sky), g.id).toBeLessThanOrEqual(15);
    }
  });
});
