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
    expect(BUILT_GAMES).toEqual(['flash-frame', 'bond-builder']);
    for (const id of BUILT_GAMES) {
      const mod = gameModule(id)!;
      const missed = questions(id).filter((q) => !mod.canPresent(q)).map((q) => `${q.skill}/${q.stage} ${q.itemKey}`);
      expect(missed, id).toEqual([]);
    }
  });

  it('a game still being built has a module but is not built, because some of its skills cannot be presented yet', () => {
    expect(IN_PROGRESS_GAMES).toEqual(['make-ten-mover']);
    for (const id of IN_PROGRESS_GAMES) {
      expect(BUILT_GAMES).not.toContain(id);
      const mod = gameModule(id)!;
      expect(mod.id).toBe(id);
      expect(questions(id).some((q) => !mod.canPresent(q)), id).toBe(true);
    }
  });

  it('Make-ten mover presents all of adding across 10, the next ten and adding across it, and nothing of subtracting yet', () => {
    const mod = gameModule('make-ten-mover')!;
    const can = new Set(questions('make-ten-mover').filter((q) => mod.canPresent(q)).map((q) => q.skill));
    expect([...can]).toEqual(['g1-add-across-10', 'g1-next-ten', 'g1-add-across-next-ten']);
    for (const skill of ['g1-add-across-10', 'g1-next-ten', 'g1-add-across-next-ten']) {
      const all = questions('make-ten-mover').filter((q) => q.skill === skill);
      expect(all.length, skill).toBeGreaterThan(0);
      expect(all.every((q) => mod.canPresent(q)), skill).toBe(true);
    }
    const subtract = questions('make-ten-mover').filter((q) => q.skill === 'g1-subtract-across-10');
    expect(subtract.length).toBeGreaterThan(0);
    expect(subtract.some((q) => mod.canPresent(q))).toBe(false);
  });

  it('every module has its own id', () => {
    expect(new Set(GAME_MODULES.map((g) => g.id)).size).toBe(GAME_MODULES.length);
  });
});
