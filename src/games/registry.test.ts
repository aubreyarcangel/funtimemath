import { describe, expect, it } from 'vitest';
import { SKILLS, buildQuestion, factsForSkill, type GameId } from '../engine';
import { BUILT_GAMES, GAME_MODULES, IN_PROGRESS_GAMES, gameModule } from './registry';

/** Every question the engine can build for a game's skills: each fact at each stage. */
function questions(game: GameId) {
  return SKILLS.filter((s) => s.game === game).flatMap((s) =>
    s.stages.flatMap((stage) => factsForSkill(s.id).map((fact) => buildQuestion({ skill: s.id, stage, fact, flashMs: 1500 }))),
  );
}

describe('game registry', () => {
  it('a built game can present every question of every one of its skills, so a child only reaches games that are whole', () => {
    expect(BUILT_GAMES).toEqual(['flash-frame', 'bond-builder', 'make-ten-mover']);
    for (const id of BUILT_GAMES) {
      const mod = gameModule(id)!;
      const all = questions(id);
      expect(all.length, id).toBeGreaterThan(0);
      const missed = all.filter((q) => !mod.canPresent(q)).map((q) => `${q.skill}/${q.stage} ${q.itemKey}`);
      expect(missed, id).toEqual([]);
    }
  });

  it('a game still being built has a module but is not built; none is now, and every module is one or the other', () => {
    expect(IN_PROGRESS_GAMES).toEqual([]);
    for (const g of GAME_MODULES) expect(BUILT_GAMES.includes(g.id) !== IN_PROGRESS_GAMES.includes(g.id), g.id).toBe(true);
  });

  it('Make-ten mover presents all four of its skills: adding across 10, subtracting across 10, the next ten and adding across it', () => {
    const mod = gameModule('make-ten-mover')!;
    const skills = SKILLS.filter((s) => s.game === 'make-ten-mover').map((s) => s.id);
    expect(skills).toEqual(['g1-add-across-10', 'g1-subtract-across-10', 'g1-next-ten', 'g1-add-across-next-ten']);
    for (const skill of skills) {
      const all = questions('make-ten-mover').filter((q) => q.skill === skill);
      expect(all.length, skill).toBeGreaterThan(0);
      expect(all.every((q) => mod.canPresent(q)), skill).toBe(true);
    }
  });

  it('Make-ten mover’s skills are all grade 1, so it never opens for a kindergarten profile', () => {
    for (const s of SKILLS.filter((s) => s.game === 'make-ten-mover')) expect(s.grade, s.id).toBe('1');
  });

  it('every module has its own id', () => {
    expect(new Set(GAME_MODULES.map((g) => g.id)).size).toBe(GAME_MODULES.length);
  });
});
