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
    expect(BUILT_GAMES).toEqual(['flash-frame', 'bond-builder', 'make-ten-mover', 'match-maker', 'steady-scale', 'many-ways', 'story-boxes', 'equal-cuts', 'bridge-builder']);
    for (const id of BUILT_GAMES) {
      const mod = gameModule(id)!;
      const all = questions(id);
      expect(all.length, id).toBeGreaterThan(0);
      const missed = all.filter((q) => !mod.canPresent(q)).map((q) => `${q.skill}/${q.stage} ${q.itemKey}`);
      expect(missed, id).toEqual([]);
    }
  });

  it('a game still being built has a module but is not built: none is now, and every module is one or the other', () => {
    expect(IN_PROGRESS_GAMES).toEqual([]);
    for (const g of GAME_MODULES) expect(BUILT_GAMES.includes(g.id) !== IN_PROGRESS_GAMES.includes(g.id), g.id).toBe(true);
  });

  it('Steady scale presents all three of its skills at every stage; two are kindergarten', () => {
    expect(SKILLS.filter((s) => s.game === 'steady-scale').map((s) => [s.id, s.grade])).toEqual([['k-balance-to-5', 'K'], ['k-balance-to-10', 'K'], ['g1-balance-to-20', '1']]);
    const mod = gameModule('steady-scale')!;
    expect(questions('steady-scale').every((q) => mod.canPresent(q))).toBe(true);
  });

  it('Many ways presents all four of its skills; three are kindergarten, so it opens for Rex and, through placement, for Sparkle', () => {
    expect(SKILLS.filter((s) => s.game === 'many-ways').map((s) => [s.id, s.grade])).toEqual([['k-forms-to-5', 'K'], ['k-forms-to-10', 'K'], ['k-forms-teens', 'K'], ['g2-forms-two-digit', '2']]);
    const mod = gameModule('many-ways')!;
    expect(questions('many-ways').every((q) => mod.canPresent(q))).toBe(true);
  });

  it('Story boxes presents all five of its skills; two are kindergarten, so it opens for Rex too', () => {
    expect(SKILLS.filter((s) => s.game === 'story-boxes').map((s) => [s.id, s.grade])).toEqual([['k-story-to-5', 'K'], ['k-story-to-10', 'K'], ['g1-story-to-20', '1'], ['g1-story-change', '1'], ['g1-story-start', '1']]);
    const mod = gameModule('story-boxes')!;
    expect(questions('story-boxes').every((q) => mod.canPresent(q))).toBe(true);
  });

  it('Make-ten mover presents all its skills: adding across 10 all three ways, subtracting across 10 by each method in turn, the next ten, adding across it, shifting a ten and subtracting within 100, and grade 2 within 100', () => {
    const mod = gameModule('make-ten-mover')!;
    const skills = SKILLS.filter((s) => s.game === 'make-ten-mover').map((s) => s.id);
    expect(skills).toEqual(['g1-add-across-10', 'g1-subtract-across-10', 'g1-subtract-from-ten', 'g1-subtract-missing-part', 'g1-next-ten', 'g1-add-across-next-ten', 'g1-shift-a-ten', 'g1-subtract-within-100', 'g1-add-across-10-other-way', 'g1-add-across-10-five-and-five', 'g2-shift-a-ten-to-100', 'g2-three-addends', 'g2-add-two-digit', 'g2-add-two-digit-regroup', 'g2-add-three-two-digit', 'g2-subtract-two-digit']);
    for (const skill of skills) {
      const all = questions('make-ten-mover').filter((q) => q.skill === skill);
      expect(all.length, skill).toBeGreaterThan(0);
      expect(all.every((q) => mod.canPresent(q)), skill).toBe(true);
    }
  });

  it('Make-ten mover’s skills are all grade 1 or 2, so it never opens for a kindergarten profile', () => {
    for (const s of SKILLS.filter((s) => s.game === 'make-ten-mover')) expect(s.grade, s.id).not.toBe('K');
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
  /** CIELAB (D65) lightness L* and chroma C* of a colour. */
  const lightnessAndChroma = (hex: string): [number, number] => {
    const [r, g, b] = channels(hex).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
    const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
    const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
    const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
    return [116 * y - 16, Math.hypot(500 * (x - y), 200 * (y - z))];
  };
  /** A pale tile: L* at least 85 and C* at most 25. */
  const isPale = (hex: string) => {
    const [L, C] = lightnessAndChroma(hex);
    return L >= 85 && C <= 25;
  };
  /** A dark tile: L* at most 25. */
  const isDark = (hex: string) => lightnessAndChroma(hex)[0] <= 25;
  /** A deep tile: L* over 25 and at most 35, and a full colour, chroma C* at least 45. */
  const isDeep = (hex: string) => {
    const [L, C] = lightnessAndChroma(hex);
    return L > 25 && L <= 35 && C >= 45;
  };
  /** A soft tile: a light tint of a colour, L* at least 75 and under 85, C* at most 35. */
  const isSoft = (hex: string) => {
    const [L, C] = lightnessAndChroma(hex);
    return L >= 75 && L < 85 && C <= 35;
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
    // Hues well apart (orange, pink, blue, green, lime), so colour alone already tells them apart; a pale tile,
    // a dark tile, a deep one and a soft one (below) are the four exceptions.
    for (const [i, a] of GAME_MODULES.entries()) {
      for (const b of GAME_MODULES.slice(i + 1)) {
        if ([a, b].some((g) => isPale(g.colour.sky) || isDark(g.colour.sky) || isDeep(g.colour.sky) || isSoft(g.colour.sky))) continue;
        expect(hueGap(a.colour.sky, b.colour.sky), `${a.id} / ${b.id}`).toBeGreaterThanOrEqual(45);
      }
    }
  });

  /**
   * The one exception (owner, 2026-11-20, docs/app/67): six hues 45 degrees apart cannot all keep clear of the
   * tens and ones colours and the highlight's gold, so one tile may be pale instead, lightness L* at least 85
   * and chroma C* at most 25 (CIELAB, D65): told from the others by being pale, not by its hue. It is still
   * held, with every other pair, to be a clearly different colour as a whole, in ordinary vision and with no
   * working red or green cones (src/app/hub-tiles.test.ts: a colour difference of at least 30 in each).
   */
  it('one tile at most is pale, and only a pale tile is let off the hue gap: Many ways’ sand', () => {
    const pale = GAME_MODULES.filter((g) => isPale(g.colour.sky)).map((g) => g.id);
    expect(pale).toEqual(['many-ways']);
    const [L, C] = lightnessAndChroma(GAME_MODULES.find((g) => g.id === 'many-ways')!.colour.sky);
    expect(L).toBeGreaterThanOrEqual(85);
    expect(C).toBeLessThanOrEqual(25);
  });

  /**
   * The second exception, for a seventh game: no hue is left, so one tile may be dark, lightness L* at most 25,
   * told from the others by being night. Every other rule still holds it, the colour differences included.
   */
  it('one tile at most is dark, and only a dark tile shares the exception: Story boxes’ night sky', () => {
    expect(GAME_MODULES.filter((g) => isDark(g.colour.sky)).map((g) => g.id)).toEqual(['story-boxes']);
  });

  /**
   * The third exception, for an eighth game: one tile may be a deep, full colour (L* over 25 and at most 35, C* at
   * least 45), told from the orange and the pink by being much darker. Every other rule still holds it.
   */
  it('one tile at most is deep, and only a deep tile shares the exception: Equal cuts’ cherry red', () => {
    expect(GAME_MODULES.filter((g) => isDeep(g.colour.sky)).map((g) => g.id)).toEqual(['equal-cuts']);
  });

  /**
   * The fourth exception, for a ninth game: one tile may be soft, a light tint, told from the full blue by being much
   * lighter. Every other rule still holds it, the three visions' too (src/app/hub-tiles.test.ts).
   */
  it('one tile at most is soft, and only a soft tile shares the exception: Bridge builder’s pale blue', () => {
    expect(GAME_MODULES.filter((g) => isSoft(g.colour.sky)).map((g) => g.id)).toEqual(['bridge-builder']);
  });

  it('the paleness measure: a pale tint is pale, and no full colour is, however light (Steady scale’s lime)', () => {
    for (const p of ['#f6e5cb', '#fcdaf8', '#ffffff']) expect(isPale(p), p).toBe(true);
    for (const c of ['#cafe00', '#7cde8d', '#ffd23f', '#e8559c']) expect(isPale(c), c).toBe(false);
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
