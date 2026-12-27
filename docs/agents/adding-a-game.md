# Adding a game with new skills

Everything a new game touches, in the order that works. Each item names the file and the test that stays red until it is done, so the red tests are your to-do list. Steady scale and Many ways (PR #126) are the worked examples: copy their shape.

## Decide with the owner first

- **The game's name.** The `GameId` carries it and, like the skill ids and the facts' item keys, it is stored in saves; it cannot be renamed once a child has played.
- **The hub tile's colour.** `src/games/registry.test.ts` and `src/app/hub-tiles.test.ts` have no free hue left. The sixth game needed a recorded exception, one pale tile, Many ways' ([docs/app/67-many-ways.md](../app/67-many-ways.md)), and the test allows exactly one pale tile and one dark one. The seventh is a second exception, one dark tile, Story boxes' ([its app note](../app/74-story-boxes.md)). The eighth is a third exception, one deep tile, Equal cuts' ([its app note](../app/75-equal-cuts.md)). The ninth is a fourth exception, one soft tile, Bridge builder's ([its app note](../app/81-bridge-builder.md)); a search of every colour in steps of 15 found only light blues and lavenders that pass the three visions' test. A tenth needs a new owner decision, and a new look at the hub's layout, which nine tiles fill.

## The checklist

1. **Design page, before the build.** `docs/teaching/<game>.md` ([README](../teaching/README.md)), written from a digest of his material ([reference/greg-tang/](../../reference/greg-tang/README.md)). Add it to the list in `docs/teaching/README.md`.
2. **Engine ids.** `src/engine/skills.ts`: `GameId`, `GAMES`, the `SkillId` union and one `skill({...})` row per skill. The array is in teaching order and the planner's focus and the placement rule read the order (the comments on the rows say which row must stay last), so place each row by its comment's logic, not at the end.
3. **Facts.** `src/engine/items.ts`: a `Fact` variant, then `enumerateFacts`, `factKey` and `expectedFor`. An answer that is a choice is a fixed number, as `COMPARE_CHOICE`, `BALANCE_CHOICE` and `FORMS_PLACE` are, so a question's expected answers stay plain numbers. Export what other folders read through `src/engine/index.ts`.
4. **Skill tests.** A file on the model of `src/engine/compare.test.ts`, `balance.test.ts` or `forms.test.ts`: the facts, the stages, the planner's steps.
5. **Saves.** New skills need no migration: `migrate` in `src/engine/persistence.ts` ends in `ensureSkills` (`src/engine/state.ts`), which gives every skill missing from a save a fresh record, with kindergarten skills set for placement when the child is in grade 1.
6. **A module, still being built.** `src/games/<GameId>/` (`boundaries.test.ts` fails if the folder is missing or named differently), registered in `GAME_MODULES` and listed in `IN_PROGRESS_GAMES` in `src/games/registry.ts`, with `canPresent` false. No child reaches a game on that list, so you can merge groundwork safely.
7. **Colour and places.** The tile's `colour` in the module; a place in each world, `src/theme/dinosaurs-places.ts` and `src/theme/unicorns-places.ts` (`hub-tiles.test.ts` asks for one per module).
8. **Voice.** `src/voice/catalogue.ts`: `GAME_NAMES`, `LINES` and `allSampleUtterances` (`catalogue.test.ts` holds the names and the samples).
9. **The grown-up screen.** `PARENT_SKILLS` in `src/app/grown-up.ts` is a `Record<SkillId, ...>`, so typecheck fails until every new skill has a name and an example.
10. **The picture and the screen.** The picture in `src/pictures/` with its export in `src/pictures/index.ts`; the game's `present.ts` and `view.ts`; its styles in `src/app/styles.css` and `src/app/phone.css`.
11. **Leave the list.** Take the game out of `IN_PROGRESS_GAMES` once `canPresent` is true for every question of every skill. From then on `registry.test.ts`, `answers.test.ts`, `spoken.test.ts` and `tools/measure/measure.test.js` sweep its skills.
12. **Measure.** `tools/measure/games.js`: `GAME_BOXES`, `SKILL_PLANS`, `SKILL_GAMES`, `DEFAULT_SKILLS` (`measure.test.js` asks for all four once the game is built). The walk reads the engine's skills and needs nothing; only the game list in the `--games` help text of `tools/walk/lib.js` names the games.
13. **Docs.** A numbered app note and its measurements page of the same name in `docs/app/measurements/`, plus the index row in `docs/app.md` (`src/app-notes.test.ts` pins numbering, headings, links and the pairing). Then `docs/engine.md` (the skill table and a numbered decision), `docs/design.md`, `CONTEXT.md` for new words, `docs/parents/<game>.md` with its row in `docs/parents/README.md`, and a section in `docs/fidelity/README.md`. Its section 12 is pinned by `src/rulebook.test.ts`: read that test before touching the table.
14. **Originality record, before merge.** `docs/originality/<game>.md`, listed in `docs/originality/README.md`. Its "look" rows can be confirmed only against built screens, so fill the rest first and the look rows when item 10 is done.

## Counts and lists that pin

Find them at HEAD, since they move with every game: `grep -rl "'match-maker'" src tools --include=*.test.ts --include=*.test.js` lists the test files that hold a list of games (the hub's tiles, the games a grade unlocks, the grown-up names). Update each list in the order the code gives it.

- **The skill count.** `src/theme/themes.test.ts` pins `SKILLS.length` (line 94) and reads the sentence in `docs/app.md` ("there are N skills ... each world has 12 mastery creatures ...") and the phrase "**N skills share 12 mastery creatures**" in `docs/teaching/flash-frame.md`, `bond-builder.md` and `make-ten-mover.md` (the page list is at line 60, and `expect(pages).toBe(3)`). Edit all four places and the pinned number together.
- **How far that sentence goes.** Each skill mastered earns one of 12 mastery creatures, dealt in order, round after round. The test has a branch for each round up to the fifth, which holds to 60 skills; there are 50 since Bridge builder (2026-12-27). The owner has not yet decided on a larger roster.
- **Other docs that say "50 skills".** `docs/agents/measuring.md` and `docs/agents/build-and-review.md` (the measure's "all 50 skills"); no test pins them, so grep for the number.

## Run the words test before every commit that touches `src/`

`src/boundaries.test.ts` bans the earlier project's words in product code, and one of them is the everyday word for a flat beam or for even stripes; it was written three times in the build of Steady scale and Many ways (in a picture's code, in a comment on a hub place that was pushed and failed the test until the final check, and in a design page, which the test does not scan). The pre-push hook now runs the test at every push ([build-and-review.md](build-and-review.md#both)); run `npx vitest run src/boundaries.test.ts` before each commit that touches `src/` as well, since a second is quicker than a refused push and a commit to fix it. Pick another word: "flat", "even", "balanced".
