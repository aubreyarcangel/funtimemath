# Skill model and mastery engine

Code: [src/engine/](../src/engine/). Words in **bold** are defined in [CONTEXT.md](../CONTEXT.md). The rules come from [design.md §2–3](design.md) and the [ADRs](adr/). Where the design was silent, the simplest rule was chosen and listed under [Interpretations](#interpretations).

The engine is pure TypeScript with no UI. Every function takes a serialisable `ChildState` and returns a new one; nothing is mutated. The clock is passed in as `now` (epoch milliseconds) and randomness as `rng` (a `() => number` in [0, 1)). Nothing inside calls `Date.now()` or `Math.random()`.

## Public API

Import from `src/engine` (the `index.ts` barrel).

| Function | What it does |
| --- | --- |
| `createChildState(profileId, grade?)` | A new **skill model** for `rex` (grade K) or `sparkle` (grade 1). |
| `setGrade(state, grade)` | The only way a grade changes. Adds the new grade's skills; removes nothing. |
| `recordAnswer(state, answer, now)` | Scores one answered item. Returns `{ state, events, scored }`. |
| `finishSession(state, game, now)` | Ends a **session** and records today as the day `game` was last played. Returns `{ state, events }` with `sessionFinished`. |
| `settleClock(state, now)` | Call when a profile is opened: re-dates any day stored under a wrong, future clock to today. |
| `planSession(state, game, now, rng)` | The ordered steps of one session: questions with their meta, and one play break. |
| `unlockedGames(state)` | Games the hub may show. |
| `suggestedGame(state, now)` | Today's highlighted game, or null. |
| `dueChecks(state, now)` | **Delayed checks** due now, most overdue first. |
| `flashDurationMs(state, skill, stage)` | The current **flash** duration for a skill stage. |
| `isStageOffered(state, skill, stage)` | Whether a skill stage can be played now. |
| `tryOutState(profileId, skill, stage, now)` | A throwaway **skill model** for a grown-up's **try-out**: the skill's grade, every prerequisite (all the way back) and the skill's earlier stages mastered, the chosen stage in practice, everything else locked, no placement. `planSession` on it focuses on the chosen stage. Never saved (Interpretation 36). |
| `adultSummary(state, now)` | `{ gradeComplete, skills }`: whether the **grade is complete**, and per skill: untouched, shaky or solid, plus the true stage and check state. |
| `serialize` / `deserialize` / `migrate` | Versioned JSON saves, validated on load. |
| `createLocalStorageAdapter(storage?, prefix?)` | Saves under `funtimemath:profile:<id>`, one key per **profile**. |
| `createMemoryAdapter(storage?)` / `createMemoryStorage()` | In-memory saves for tests and previews. |
| `createKeyValueAdapter(getStorage, prefix?)` | The shared adapter both of the above use. |
| `SaveLoadError` | The typed error thrown for an unusable save. |
| `seededRng(seed)` | A small seeded random source (mulberry32). |
| `dayNumber(now)` / `dayToIsoDate(day)` | Local calendar days. |

Data: `DEFAULTS`, `SKILLS`, `STAGES`, `GAMES`, `PROFILES`, `getSkill`, `skillsForGrade`, `factsForSkill`.

### Answer

```ts
interface Answer {
  skill: SkillId;
  stage: Stage;
  itemKey: string;            // from the QuestionSpec
  firstTryCorrect: boolean;   // the only thing that counts
  secondTryCorrect?: boolean; // after a wrong first try: false = second miss
  kind: 'practice' | 'check' | 'placement' | 'warmup'; // from step.meta.kind
  muted: boolean;
  responseMs: number;         // recorded only; never used in a decision
}
```

### Events

`recordAnswer` and `finishSession` return events for the reward layer. The engine implements no rewards and no theme.

- `{ type: 'sessionFinished', game, day }`: every finished session, whatever the score. Earns an **egg**.
- `{ type: 'skillMastered', skill, day }`: every stage of the skill is **mastered**. Earns a **mastery creature**. Emitted once per skill per profile.

### Plan steps: what the UI may read

A plan step is either `{ type: 'playBreak' }` or `{ type: 'question', question, meta }`.

`question` (a `QuestionSpec`) is what the child sees, and the UI may render all of it:

- `skill`, `stage` and `itemKey`;
- `fact` (the numbers);
- `frame`: `five-frame`, `ten-frame`, `two-ten-frames`, `tens-and-ones` or null;
- `showCounters`, and `flashMs` (null if the picture stays);
- `equation`: `none`, `numerals` or `missing-part`;
- `expected` (answer parts in order) and `needsHearing`;
- `makeTen`, for addition across a ten: `{ split: 'second', toTen, rest }`.

Nothing in `question` says whether it is practice, a delayed check or placement. A check question equals a practice question of the same skill, stage and fact (tested).

`meta` is bookkeeping and is never rendered. It holds `kind`, `hints`, `scored` and `droppedFrom`. The UI may read it only to:

- send `kind` back with the answer;
- decide, after a wrong first try, whether to reveal the model and let the child fix the answer (`hints`). Checks and placement get no reveal;
- skip recording when `scored` is false (warm-ups).

The UI must not use `meta` to change anything shown before the child answers: no different prompt, art, sound, timing or order cue.

One known visible difference remains. A check on the speed stage flashes at 500 ms, while that stage's practice uses its current duration. Practice is usually already at 500 ms by then.

## DEFAULTS

All tunable numbers live in [config.ts](../src/engine/config.ts).

| Key | Value | Meaning |
| --- | --- | --- |
| `windowSize` | 10 | Recent scored first tries the accuracy gate looks at |
| `passCount` | 9 | Correct needed in the window |
| `checkOffsetsDays` | [1, 3, 7] | Calendar days after the gate day when checks fall due |
| `checkLength` | 6 | Questions per delayed check |
| `checkPassCount` | 5 | First-try correct needed to pass a check |
| `placementLength` | 4 | Questions per grade 1 placement set |
| `placementPassCount` | 3 | First-try correct needed to pass a placement set |
| `sessionLength` | 12–15 | Questions per session |
| `flashDurationsMs` | [3000, 2000, 1500, 1000, 500] | Flash display durations, longest first |
| `flashStepDown` | 5 of 5 | Correct at the current duration to step shorter |
| `flashStepUp` | 2 of 3 | Misses at the current duration to step longer |
| `maxChecksPerSession` | 1 | Delayed checks woven into one session |
| `reviewEvery` | 3 | Every 3rd practice question is review |
| `prerequisiteStage` | `counters` | A prerequisite skill counts as met once this stage passes its accuracy gate |

## Rules as implemented

### Skills and stages

The skill maps in [skills.ts](../src/engine/skills.ts):

| Id | Grade | Game | Prerequisites | Speed |
| --- | --- | --- | --- | --- |
| `k-see-to-5` | K | flash-frame | none | yes |
| `k-see-6-to-10` | K | flash-frame | k-see-to-5 | no |
| `k-more-to-10` | K | flash-frame | k-see-6-to-10 | no |
| `k-join-to-5` | K | bond-builder | k-see-to-5 | no |
| `k-split-to-5` | K | bond-builder | k-join-to-5 | yes |
| `k-join-to-10` | K | bond-builder | k-join-to-5, k-see-6-to-10 | no |
| `k-split-to-10` | K | bond-builder | k-split-to-5, k-join-to-10 | no |
| `k-teens` | K | flash-frame | k-more-to-10 | no |
| `k-see-21-to-50` | K | flash-frame | k-teens | no |
| `k-see-51-to-100` | K | flash-frame | k-see-21-to-50 | no |
| `g1-pairs-to-10` | 1 | bond-builder | k-split-to-10 | yes |
| `g1-see-to-20` | 1 | flash-frame | k-teens | no |
| `g1-add-across-10` | 1 | make-ten-mover | g1-pairs-to-10, k-teens | no |
| `g1-subtract-across-10` | 1 | make-ten-mover | g1-add-across-10 | no |
| `g1-subtract-from-ten` | 1 | make-ten-mover | g1-subtract-across-10, all four support stages (`prerequisiteStage: 'missing'`) | no |
| `g1-subtract-missing-part` | 1 | make-ten-mover | g1-subtract-from-ten, all four support stages (`prerequisiteStage: 'missing'`) | no |
| `g1-next-ten` | 1 | make-ten-mover | g1-add-across-10 | no |
| `g1-add-across-next-ten` | 1 | make-ten-mover | g1-next-ten | no |
| `g1-add-across-10-other-way` | 1 | make-ten-mover | g1-add-across-10, all four support stages (`prerequisiteStage: 'missing'`) | no |

A kindergarten profile has the K skills. A grade 1 profile has all of them; the K skills are placed first.

Every skill has the **stages** counters → blank → numerals → missing. A skill where the **speed stage** applies adds `fast` after `missing`.

How each stage shows a fact:

- **counters**: the frame with counters. Flash frame skills flash it.
- **blank**: a blank frame; the quantity is only spoken, so `needsHearing` is true.
- **numerals**: numerals only, no frame.
- **missing**: an equation with a missing part.
- **fast**: counters flashed at the current flash duration.

When the picture is shown, a "see" item asks how many and then how many more make the target (`expected: [count, target − count]`). Otherwise it asks only how many more.

A join (two parts, `a` and `b`) asks the total at every stage (`expected: [a + b]`).

When the picture is shown, an addition across a ten (`add`, `add-across`) asks how many of the second number fill the ten and then the total (`expected: [toTen, a + b]`, with `toTen` as in `makeTen`). 8 + 6 expects `[2, 14]`; 87 + 7 expects `[3, 94]`. At blank and numerals it asks the total; at missing, the second number.

### Grade caps

Each skill's items are a finite list of facts (`factsForSkill`). Tests check every fact at every stage, and 300 seeds per skill stage, against the caps:

- K: every number within 10. Teens appear only as 10 and n (11 to 19). Quantities past 20 appear only as tens and 1 to 9 ones (21 to 99, never a multiple of ten), in `k-see-21-to-50` and `k-see-51-to-100`; their missing stage asks the ones (the ADR 0001 amendment).
- Grade 1: every number within 20. The exceptions are next-ten items (21–99 to the next ten, at most 100) and single-digit additions across the next ten (sum at most 100).

Make-ten items split the second addend first: 8 + 6 shows `toTen: 2, rest: 4`. At the counters stage `toTen` is also the first answer part, so `expected[0] + rest = b` (tested). `toTen` is 1 to 8, so the caps hold.

### Recording answers

- Only `firstTryCorrect` counts. A fixed second try is still a miss.
- **Voice gate**: an answer to a must-hear question (the blank stage) given while muted is not scored, and `scored` is false.
- Which answers count:
  - practice: only for a stage that `isStageOffered`;
  - check: only when that stage's check is due today and the stage `isStageOffered`;
  - placement: only while placement is pending;
  - warm-up: never.
  Anything else returns `scored: false` and leaves progress unchanged.
- **Second miss**: if the first try was wrong and `secondTryCorrect` is `false`, that item (skill and item key) is shown one stage lower. The skill stage does not move. When that stage's practice is next planned, the dropped item comes first, with `meta.droppedFrom` set. A correct first try at the lower stage returns it to its own stage. Another second miss lowers it again. Nothing drops below counters.
- `responseMs` is kept (the last 10 per stage) for the adult view and used for nothing else.
- Any stored calendar day later than today is written back as today first (see "Clock safety").

### Accuracy gate

A stage passes when its last 10 scored practice first tries include at least 9 correct. It needs 10 answers, and there is no streak rule. Older answers age out of the window.

Passing has these effects at once:

- the stage becomes `awaitingChecks` and the gate day is recorded;
- the next stage opens;
- every skill whose prerequisites are now met opens at its first stage.

A prerequisite is met once its counters stage has passed the gate, unless the skill that depends on it names another stage (`SkillDef.prerequisiteStage`). For example, Bond builder opens for a kindergarten child as soon as `k-see-to-5` passes counters (with `k-join-to-5`). The later subtracting methods name `missing`: take from ten opens only once every support stage of take to ten has passed the gate, and the missing part likewise after take from ten. Adding across 10 the other way names `missing` too: it opens once every support stage of adding across 10 has passed the gate. Progression does not wait for delayed checks.

Practice answers on a stage already through the gate still roll through its window, but cannot change its status. Only a delayed check can send a stage back.

### Order rule

The numerals, missing and fast stages are offered only after that skill's own counters stage has passed its gate (`gatePassedEver`). A newly opened skill always starts at counters. A test plays 40 random sessions and checks the rule holds.

### Delayed checks

- Check n falls due on the local calendar day `gateDay + [1, 3, 7][n−1]`, and never on the same day as the previous check of that stage. The due day is `max(gateDay + offset, lastCheckDay + 1)`. After an absence, overdue checks come on return, one per day per skill stage, in order.
- Calendar days come from the injected clock in the device's time zone. 23:59 and 00:01 are on different days. Daylight-saving changes do not shift days. Tests run in America/New_York.
- A check is 6 unhelped questions and passes at 5 or more first-try correct. It renders as an ordinary practice question.
- A check can be finished in a later session on the same day. Partial answers from an earlier day are discarded, and the check starts again.
- When all three checks pass, the stage is `mastered`. When every stage of a skill is mastered, `skillMastered` is emitted, once per skill.
- A failed check is a **slip**:
  - the stage returns to `practice`;
  - its window is cleared and its checks reset;
  - the slip is counted.
  Later stages and dependent skills stay open, and nothing earned is touched. Passing the gate again schedules fresh checks from the new gate day.
- Check answers do not enter the accuracy window or move the flash duration.

### Clock safety

Stored calendar days later than today can only come from a device clock that was wrong and ahead. These days are the gate day, last check day, mastered day, slip day, placement day, last session day and the day each game was last played. Two things handle them:

- When deciding what is due, they are read as today, so `nextCheckDay` never lands years ahead.
- They are written back as today by `settleClock(state, now)`, which the app should call when a profile is opened. `recordAnswer` (even for an unscored answer) and `finishSession` (even for a session with no answers) do the same.
- So after the clock is corrected, the gate is re-dated to today as soon as the profile is opened or played, and the next check falls due at the normal offset from that day. Tests cover each of these paths.

### Grade 1 placement

A grade 1 profile places each kindergarten skill the child has never answered:

- **The set**: one set of 4 unhelped questions at the counters stage.
- **Pass** (3 or more right): the support stages (counters, blank, numerals, missing) count as through the accuracy gate. Delayed checks run on one track per placed skill, on its `missing` stage, at +1, +3 and +7 days.
  - When the track's three checks pass, every support stage becomes mastered.
  - When a track check fails, the skill restarts at the counters stage, as if the placement had failed, and the slip is counted on the counters stage. Skills it already opened stay open.
  - The speed stage, where it applies, opens for practice and is earned normally. When a placed skill slips, the speed stage keeps all its progress (status, window, checks and flash duration). It is just not offered, and its own due check is not asked, until counters passes its gate again.
- **Fail**: the skill opens for practice at the counters stage if its prerequisites are met; otherwise it stays locked and opens at counters by the usual rule once they are (Interpretation 39).

Placing all ten kindergarten skills brings ten checks, not one per stage. Grade 1 skills open once their prerequisites are met. The adult summary shows the track (`placementTrack`).

So a placed skill's speed stage starts slowly. A session's focus is the furthest-unlocked skill of the game, which in Flash frame and Bond builder is the grade 1 skill, so a placed `fast` stage comes up only as review until every stage of that grade 1 skill has passed its gate.

### Flash timing

Each skill stage keeps a duration index into `[3000, 2000, 1500, 1000, 500]` ms, starting at 3000. Only practice first tries move it:

- 5 correct out of the last 5 at the current duration → one step shorter.
- 2 misses in the last 3 at the current duration → one step longer.
- Each step clears the record, so each duration is earned afresh. The duration never goes past either end.
- A skill may stop short of 500 ms (`SkillDef.shortestFlashMs`, one of the durations). Quantities to 100 stop at 1000 ms (his 1 second by the end of kindergarten, rules R116); every other skill steps as before (tested).

Pictures flash at the counters stage of Flash frame skills, and at the `fast` stage of every speed skill. At the `fast` stage, only first tries given at 500 ms enter the accuracy window. "Fast" means passing the gate at the shortest duration. The answer itself is never timed.

### Session planning

`planSession(state, game, now, rng)` returns `{ game, steps }`.

1. Length: a uniform draw from 12 to 15 questions.
2. Due delayed checks for this game's skills: at most 1 check, the most overdue first, with its remaining questions. Only checks on stages that are offered now are asked, so the numerals-after-counters order holds for checks too. A fast-stage check flashes at 500 ms; other checks use the stage's current duration.
   - Because an offered stage is always in the review pool, a session with a check always has practice to fill it. A check-only session cannot occur (tested).
3. Pending placement sets for this game's skills.
4. Practice. The focus is the lowest open practice stage of the furthest-unlocked skill (in teaching order) for this game. Every 3rd practice question is review, drawn uniformly from the game's other open stages: earlier passed stages, slipped stages, and other stages still in practice. If no focus exists, every practice question is review. The same item is not shown twice in a row (best effort).
5. If nothing is open to practise (the game has only placement), the session is filled to full length with **warm-ups**. These are counters-stage questions on the skills being placed, round-robin, helped and unscored (`meta.kind: 'warmup'`, `meta.scored: false`).
6. The check questions are woven in. They alternate with the other questions from the very start, and the rng decides whether a check or another question comes first. No two check questions sit side by side as long as there are other questions left, which there always are: a session has at least 12 questions and a check at most 6. A check may run past the play break.
7. One play break goes after `⌊n / 2⌋` questions.

Every plan for every unlocked game has 12 to 15 questions. This is tested for both profiles through 60 sessions of play. The same state, clock and seed always give the same plan.

### Games

- `unlockedGames`: a game is open when any of its skills, in the profile's grade, has an offered stage or a pending placement. Make-ten mover has no kindergarten skills, so it never opens for kindergarten.
- `suggestedGame`, in three steps (issues [#25](https://github.com/aubreyarcangel/funtimemath/issues/25) and [#31](https://github.com/aubreyarcangel/funtimemath/issues/31); measured under [Simulated children: the suggested game](#simulated-children-the-suggested-game)):
  1. the first open game, in game order, with a pending placement;
  2. otherwise the game with the most overdue due check (the earliest due day), counting only checks on offered stages. Ties go to game order, so a check in Make-ten mover that has waited longer comes before a newer one in Flash frame;
  3. otherwise the open game that has gone longest without a session (`lastPlayedDay`; a game never played has waited longest). Ties go to game order. So every open game gets a turn.
- It only chooses which tile the hub highlights. The child can pick any open game on the hub, whatever is highlighted.
- **The day each game was last played** (`ChildState.lastPlayedDay`): per game, the calendar day its last session finished. Only `finishSession` writes it, so a session left part-way does not count, and nor do answers alone (Interpretation 40). A try-out never touches it: it plays on a throwaway skill model that is never saved (Interpretation 36). `setGrade` keeps it in both directions. A game with no entry has never been played; a new profile, and a save from before #31, have none.

### Adult summary

For each skill of the grade, a rating:

- **solid**: every stage is mastered.
- **untouched**: no scored answer on any stage, and no placement answer.
- **shaky**: anything else. That covers in practice, awaiting checks, slipped, and placed with the track in progress.

Each skill also shows its placement status, its placement track, whether its mastery creature was earned, and for each stage:

- status, and correct out of the window;
- gate date, checks passed, next check date, and whether a check is due now;
- date mastered;
- slips, and date of the last slip;
- current flash duration and number of scored answers.

The summary is `{ gradeComplete, skills }`, with the skills above in `skills`. `gradeComplete` is true when every skill of the profile's grade is solid, so every stage of every one of them is mastered. ADR 0001 asks for it: promotion is an adult action, and this reports when the grade is done. The grown-up progress screen shows it as a banner ([app.md](app.md), Interpretation 49).

- It uses the same skills as the ratings: the kindergarten skills for a kindergarten profile, and every skill, placed kindergarten skills included, for a grade 1 profile. Grade 1 records kept on a profile set back to kindergarten are ignored (Interpretation 15). Each skill's stages are its own, so `fast` counts only where the speed stage applies.
- It reuses the mastery rules: a stage counts once its three delayed checks have passed. One stage still in practice or awaiting checks makes it false. So does a **slip**, because a failed check sends the stage back to practice (on a placed skill's check track, all four support stages restart at counters). A stage mastered again after a slip counts; the slip count is history.
- A new profile is not complete.
- It is worked out each time the summary is computed. Nothing is saved, and planning and unlocking do not read it.

### Persistence

- A save is the `ChildState` as JSON with `version: 1`.
- `migrate(raw)` checks `version`, refuses saves from a newer app, and applies `MIGRATIONS[from]` one version at a time. Each step must raise `version` by exactly 1.
- It then validates the profile and grade, and normalises every record against the shape of a new one:
  - **Stage record**: each field is kept if valid, otherwise replaced by the new-record default. Unknown fields are dropped.
    - A missing stage record (a stage added since the save was written) is filled in as a fresh locked record.
    - A stage record that is present but not an object makes the save `corrupt`, rather than guessing at progress. So does a skill's `stages` that is present but not an object; a missing `stages` is filled in with fresh locked records.
    - A missing or unknown `status` makes the save `corrupt`, for the same reason.
    - `awaitingChecks` with no valid gate day is degraded to `practice`, keeping `gatePassedEver`. The exception is the support stages that follow a passed placement's check track, which legitimately have no gate day.
  - **Placement**: an invalid placement becomes null. A pending placement already holding a full set is decided from its first 4 results, with the same outcome as when the last answer arrives, so it cannot get stuck.
  - **Item drops**: invalid entries are dropped and duplicates removed. A drop's fact is rebuilt from its item key and never trusted from the save.
  - **Skills**: ids no longer in the map are dropped. Skills and stages added since the save was written are filled in.
  - **The day each game was last played**: kept for each known game with a whole-number day; anything else is dropped. A save from before issue #31 has none, so every game loads as never played and nothing else changes (tested on a save the app wrote before the change, [fixtures/save-before-31.json](../src/engine/fixtures/save-before-31.json)). The version stays 1: like every field here, it is normalised on load, so no migration step is needed. An older app reading a newer save drops the field, as it drops any unknown field.
- An unusable save throws `SaveLoadError` with a `reason` and the stored `raw` text:

  | `reason` | Meaning | What the caller should do |
  | --- | --- | --- |
  | `unreadable` | Not JSON | `quarantine`, start fresh |
  | `corrupt` | No version, unknown profile or grade, no skills, malformed stages or a malformed stage record, or an unknown stage status | `quarantine`, start fresh |
  | `wrong-profile` | Another profile's save stored under this key | `quarantine`, start fresh |
  | `newer-version` | Written by a newer app | Leave the save alone |

- Adapters: every adapter is built by `createKeyValueAdapter`, so the profile-key check and quarantine are shared. `quarantine(profileId)` copies the stored text to `<key>.corrupt.<n>`, using the next free n so an earlier quarantined save is never overwritten. It then clears the key and returns the key it used, or null if nothing was stored.
- The throw contract:
  - `load` returns null when there is no save, and throws `SaveLoadError` as above.
  - `save` throws whatever the storage throws, such as `QuotaExceededError` when storage is full or `SecurityError` when storage is blocked in some private browsing modes. The caller should keep playing from the in-memory state.
  - Any method may throw if the storage cannot be reached. `localStorage` is looked up lazily, on first use.

## Simulated children

[simulation.test.ts](../src/engine/simulation.test.ts) runs 4000 simulated children per accuracy on `k-see-to-5` counters. Each child practises up to 40 questions. Children who pass the gate then play one session a day for 28 days: any due 6-question check first, then 13 practice questions if the stage is back in practice after a slip.

| Accuracy | Gate within 40 | Mastered, given the gate (28 days) | Mastered with no slip, given the gate | Mastered overall |
| --- | --- | --- | --- | --- |
| 50% | 0.134 | 0.002 | 0.000 | 0.000 |
| 70% | 0.726 | 0.376 | 0.075 | 0.273 |
| 90% | 0.999 | 0.998 | 0.681 | 0.998 |

The no-slip column matches the binomial expectation. A check passes with probability P(at least 5 of 6), cubed for three checks: 0.42³ ≈ 0.074 at 70% and 0.886³ ≈ 0.695 at 90%.

- A 50% child effectively never reaches mastered.
- A 70% child still gets through the 9-of-10 window fairly often, but rarely passes the three checks without slipping. With daily retries, about a quarter reach mastered within four weeks.
- A 90% child nearly always does.

## Simulated children: the suggested game

[suggestion.sim.test.ts](../src/engine/suggestion.sim.test.ts) compares rules for `suggestedGame` (issues #25 and #31). A new child plays one session a day of the suggested game, at 4 pm, every question answered. Each answer is right on the first try with probability 85% (40 children, seeds 7919 × 1 to 40), or always (one child, seed 1); a wrong first try is fixed on the second. Planning and answers draw from separate seeded streams, so the k-th answer of every rule uses the same draw. The games are taken from the game list, so a game added there needs no change to the simulation.

**Days late** is the day a delayed check is first asked minus its due day. Each check (a stage's first, second or third, per gate pass) counts once. Each lateness cell is n / median / 90th percentile / max (nearest rank).

### Grade 1, placement answered like any question

A new grade 1 child, until grade complete or day 600 (the always-right child up to day 400). Measured with the 17 skills of 2026-11-12. The days grow as skills are added: with 16 skills, the always-right child finished on day 133 under every rule then measured.

| Rule | Always right: grade complete on day | 85%: grade complete by day 600 | 85%: mean day, of those | 85%: Make-ten mover share of sessions | 85%: days late, all games | Always right: days late, all games |
| --- | --- | --- | --- | --- | --- | --- |
| Before #25: placement or a due check first, in game order; then least-advanced skill | 145 | 0 of 40 | - | 25% | 11727 / 1 / 4 / 62 | 141 / 5 / 13 / 15 |
| Placement, then most unfinished stages | 145 | 40 of 40 | 373.1 | 45% | 12441 / 2 / 21 / 160 | 141 / 12 / 40 / 76 |
| Placement, then most unfinished stages, a due check breaks ties | 145 | 40 of 40 | 377.9 | 44% | 12497 / 2 / 21 / 150 | 141 / 12 / 40 / 76 |
| Placement, then the next check due soonest, then most unfinished | 145 | 40 of 40 | 381.1 | 43% | 12497 / 1 / 5 / 11 | 141 / 9 / 13 / 15 |
| Placement, then a check 3 or more days overdue, then most unfinished | 145 | 40 of 40 | 379.1 | 43% | 12516 / 3 / 5 / 10 | 141 / 9 / 13 / 14 |
| #25: placement, then the most overdue check, then most unfinished | 145 | 40 of 40 | 380.6 | 45% | 12558 / 1 / 5 / 11 | 141 / 9 / 13 / 15 |
| **The rule now (#31):** placement, then the most overdue check, then the game longest without a session | 146 | 40 of 40 | 393.6 | 42% | 12470 / 1 / 4 / 9 | 141 / 8 / 12 / 14 |

Days late per game (n / median / p90 / max):

| Rule | 85%: Flash frame | 85%: Bond builder | 85%: Make-ten mover | Always right: Flash frame | Always right: Bond builder | Always right: Make-ten mover |
| --- | --- | --- | --- | --- | --- | --- |
| Before #25 | 3207 / 1 / 3 / 8 | 3168 / 1 / 3 / 62 | 5352 / 2 / 4 / 26 | 27 / 4 / 6 / 6 | 30 / 3 / 5 / 6 | 84 / 10 / 14 / 15 |
| Most unfinished stages | 3174 / 2 / 31 / 160 | 3409 / 1 / 26 / 137 | 5858 / 2 / 17 / 67 | 27 / 18 / 55 / 69 | 30 / 17 / 62 / 76 | 84 / 12 / 18 / 26 |
| Most unfinished, a due check breaks ties | 3172 / 2 / 33 / 150 | 3490 / 1 / 21 / 137 | 5835 / 2 / 16 / 75 | 27 / 18 / 55 / 69 | 30 / 17 / 62 / 76 | 84 / 12 / 18 / 26 |
| Next check due soonest | 3157 / 1 / 5 / 9 | 3652 / 1 / 5 / 9 | 5688 / 1 / 4 / 11 | 27 / 9 / 12 / 13 | 30 / 9 / 13 / 14 | 84 / 10 / 14 / 15 |
| A check 3+ days overdue first | 3189 / 3 / 6 / 10 | 3610 / 3 / 5 / 9 | 5717 / 3 / 5 / 9 | 27 / 9 / 12 / 13 | 30 / 9 / 13 / 14 | 84 / 8 / 13 / 14 |
| #25 | 3180 / 2 / 5 / 9 | 3537 / 1 / 4 / 9 | 5841 / 1 / 5 / 11 | 27 / 9 / 12 / 13 | 30 / 9 / 13 / 14 | 84 / 10 / 14 / 15 |
| **The rule now (#31)** | 3205 / 2 / 5 / 9 | 3603 / 1 / 5 / 9 | 5662 / 1 / 4 / 9 | 27 / 9 / 12 / 13 | 30 / 9 / 13 / 14 | 84 / 8 / 12 / 13 |

- Under the rule before #25, a day with any check due in Flash frame or Bond builder went to that game, as they come first in game order, so Make-ten mover was suggested only on days neither had one. None of the 40 children finished by day 600.
- Most unfinished stages alone finished all 40 but, ignoring checks, left them late: for the always-right child a median of 12 days and up to 76.
- The rule of #25 finished all 40 and kept checks about as late as before #25. Next check due soonest is as good on lateness but reads future due days; a 3-day threshold adds a number to the rule for no clear gain.
- **What #31 costs.** The always-right child finishes one day later (146 against 145), and the 85% children 13 days later on average (393.6 against 380.6), with Make-ten mover at 42% of sessions against 45%. Turns now go round every open game, including one whose stages are all mastered, where #25 sent the child to the game with the most left to do. No check is later than under #25: the worst is 9 days for the 85% children (11 under #25) and 14 for the always-right child (15).

### Every open game gets a turn: kindergarten, and grade 1 failing every placement

The child Bond builder kept waiting before #31 (issue #31). Kindergarten: a new kindergarten profile for 200 days. Grade 1 failing every placement: a new grade 1 profile that answers every placement question wrong, then practises like any child, for 90 days. "Longest wait" is the longest run of days on which Bond builder was open, still had a stage not mastered, and another game was suggested. The 85% columns are over the 40 seeds.

| Rule | Kindergarten, always right: Bond builder opens on day / first suggested on day / longest wait | Kindergarten 85%: worst days from opening to first suggested; worst longest wait | Grade 1 failing every placement, always right: Bond builder sessions in 90 days | Grade 1 failing every placement, 85%: fewest / mean Bond builder sessions in 90 days |
| --- | --- | --- | --- | --- |
| Before #25 | 2 / 54 / 52 | 90; 90 | 23 | 2 / 12.6 |
| Most unfinished stages | 2 / 9 / 7 | 29; 31 | 25 | 11 / 22.2 |
| Most unfinished, a due check breaks ties | 2 / 9 / 7 | 29; 32 | 25 | 13 / 22.2 |
| Next check due soonest | 2 / 54 / 52 | 107; 107 | 70 | 12 / 51.9 |
| A check 3+ days overdue first | 2 / 9 / 8 | 74; 90 | 70 | 13 / 26.6 |
| #25 | 2 / 54 / 52 | 97; 102 | 70 | 11 / 27.7 |
| **The rule now (#31)** | 2 / 3 / 8 | 1; 66 | 53 | 6 / 29.7 |

- Under #25 a new kindergarten child tied 17 to 17 on unfinished stages between Flash frame and Bond builder, so Flash frame won every day and Bond builder, open from day 2, was first suggested on day 54. Now it is suggested the day after it opens, and waits at most 8 days.
- A grade 1 child who fails every placement had Bond builder in 70 of 90 sessions under #25 (Flash frame waited instead); now it gets 53 and Flash frame gets its turns too. With the two Flash frame skills of #13 (measured on a scratch merge), #25 gave Bond builder 2 sessions of 90 and the rule now 43.
- Step 2 still comes first: a child right 85% of the time often has a Flash frame check due every day, so Bond builder can still wait (66 days at worst for a kindergarten child; 6 sessions in 90 at worst for a grade 1 child failing every placement). See Known limits.

### What the normal suite asserts

The normal suite runs `suggestedGame` beside the rule before #25 and the rule of #25 on the same simulated children and compares them. It asserts no fixed days, so it holds when a skill is added:

- the always-right child (seed 1): grade complete no more than 3 days (`FINISH_SLACK`) later than under either earlier rule (measured: 146 against 145; issue #31 accepted one to three days), and no check more than 2 days (`LATE_SLACK`) later than either rule's latest;
- three 85% children (seeds 7919 × 1 to 3), each run for at most four times the always-right child's days: each reaches grade complete, where the rule before #25 leaves at least one unfinished; Make-ten mover gets a larger share of sessions than under the rule before #25; and no check is more than 2 days later than either earlier rule's latest;
- a new kindergarten profile (always right, and 85% for three seeds) is suggested Bond builder within 3 days of it opening;
- a grade 1 child who fails every placement, then answers everything right, gets Bond builder at least 30 sessions in its first 90 days.

The full tables take about 50 seconds and are opt-in:

```sh
SUGGESTION_SIM=1 npx vitest run src/engine/suggestion.sim.test.ts --silent=false
```

`SUGGESTION_SIM_N=1,2,5` adds the "a check N or more days overdue first" rule for each N listed.

## Interpretations

Where docs/design.md was silent or ambiguous, these choices were made.

1. **Kindergarten skill 4 is two tracked skills.** "Split totals to 5, then to 10 (speed stage only within 5)" became `k-split-to-5` (with speed) and `k-split-to-10` (without), so the speed stage applies cleanly per skill.
2. **Game for each skill.** Teens and see-to-20 are in Flash frame (on two ten frames). All pairs to 10 is in Bond builder. All grade 1 adding and subtracting across a ten, next ten and across the next ten are in Make-ten mover.
3. **Prerequisite graph.** The design gives the order but not the prerequisites. They are in the table above.
4. **When a prerequisite is met (owner decision).** It is met once its counters stage passes the accuracy gate (`DEFAULTS.prerequisiteStage`). Each skill's own numerals-after-counters order is unchanged.
5. **Every skill has all four support stages.** The speed stage is a fifth stage, `fast`, after `missing`.
6. **What each stage shows.** This is listed under "Skills and stages" above.
7. **Only the blank stage needs hearing.** At that stage the quantity is given only by voice. Every prompt is spoken, but elsewhere the picture or numerals carry the numbers.
8. **Fact ranges per skill:**
   - see to 5: counts 1–5;
   - see 6 to 10: counts 6–10;
   - more to 10: counts 1–9;
   - join to 5: two parts of 1 or more, totals 2–5; join to 10: the same, totals 6–10 (fact kind `join`, key `join:2+3=?`);
   - split to 5: totals 2–5, parts 1 to total−1;
   - split to 10: totals 6–10, parts 1 to total−1;
   - teens: 11–19;
   - quantities 21 to 50: 21–49, not multiples of 10; 51 to 100: 51–99, not multiples of 10 (fact kind `quantity`, key `quantity:37`; `expected` is the number, or its ones at the missing stage);
   - pairs to 10: totals 1–10, parts 0 to total;
   - see to 20: counts 11–19;
   - add across 10: a and b from 2 to 9, with a + b ≥ 11;
   - subtract across 10: totals 11–18, take 2–9, difference under 10, by take to ten; subtract from ten and subtract as a missing part: the same facts by their own method;
   - next ten: 21–99, not multiples of 10;
   - add across the next ten: a from 21 to 89, not a multiple of 10, b from 2 to 9, crossing the ten (ones of a + b ≥ 11).
9. **"Within 100" means every number is at most 100.** The largest sum generated is 98. The design's example was 97 + 7 = 104, which is past the cap. The owner approved correcting it to 87 + 7 in docs/design.md.
10. **Not built yet:** "split either number" (the later, deeper make-ten stage) and equal-groups seeing. The design says equal groups is not tracked.
11. **A second miss is within one presentation.** It means the first try was wrong and the fix (with the model in view) was also wrong. The game signals it with `secondTryCorrect: false`. Drops do not apply to checks, placement or warm-ups.
12. **Placement uses counters-stage questions.** This respects the numerals-after-counters order rule. A placement set is 4 unhelped questions, passing at 3 (its own DEFAULTS).
13. **Which kindergarten skills are placed.** A grade 1 profile places only the kindergarten skills the child has never answered. A new Sparkle places all of them; a promoted Rex places only untouched ones. Placement sets are not limited by `maxChecksPerSession`.
14. **Placement check track (owner decision).** A passed placement is checked on one track, the `missing` stage. A failed track check restarts the four support stages at counters, as a failed placement would; the slip is counted on counters. The speed stage keeps all its progress, but it is not offered, and its own due check is not asked, until counters passes again.
15. **`setGrade('K')` on a grade 1 profile** keeps the grade 1 records and hides them.
16. **The speed stage counts only at 500 ms.** Its accuracy window takes only first tries given at the shortest flash. Kindergarten skills keep their kindergarten speed rule inside a grade 1 profile.
17. **The flash rule:** 5 of 5 to step shorter, 2 misses in the last 3 to step longer, and the record clears on each step. It is kept per skill stage and moved only by practice answers. Fast-stage checks flash at 500 ms; other checks and placement use the current duration.
18. **Check timing details.**
    - A check's due day is `max(gateDay + offset, lastCheckDay + 1)`.
    - Partial check answers are kept within a calendar day.
    - Check answers given when no check is due are not scored.
19. **1 delayed check per session.** A 6-question check alternates with the 6 to 9 other questions of a session. Further due checks wait for the next session, the same day or later. With no daily cap, a child can play again. Each skill stage gets at most one check per calendar day.
20. **Check weaving.** Check questions alternate with other questions from the start, with the first slot chosen at random. A check is no longer kept before the play break; it may run past it.
21. **Warm-ups.** When a game has nothing open to practise yet, warm-ups fill the session. They are helped, unscored counters questions on the skills being placed.
22. **Focus and review.** The focus is the furthest skill's lowest practice stage. Review is every 3rd practice question, drawn uniformly from the game's other open stages.
23. **`suggestedGame`** prefers pending placement, then the game with the most overdue check (issue #25), then the open game that has gone longest without a session (issue #31); ties go to game order. It only sets the hub's highlight: the child can pick any open game.
24. **When `skillMastered` fires.** It needs every stage mastered, and fires once per skill per profile.
25. **Adult summary** definitions are as above. A grade is complete when every skill the profile's grade shows is solid; for grade 1 that includes the placed kindergarten skills.
26. **`finishSession` always emits `sessionFinished`,** even for a session with no answers.
27. **Answers for a locked or not-offered stage are not scored.**
28. **Clock safety.** Future stored days are read as today when planning, and written back as today by `settleClock`, `recordAnswer` and `finishSession`. Reading them as today alone is not enough: the due day would move to tomorrow every day. The engine cannot write during `planSession` or `dueChecks`, which are pure queries, so the app should call `settleClock` when a profile opens.
29. **Load normalises rather than rejects** wherever a field can take its new-record default. A save is rejected when it has no usable version, profile, grade or skills, or when a stage record is malformed or has an unknown status. A missing stage record is filled in.
30. **Due checks on stages that are not offered wait.** `dueChecks` still lists them, so the adult view shows them, but `planSession` and `suggestedGame` ignore them until the stage is offered.
31. **Adding across a ten with counters asks two parts (owner decision).** Make-ten mover's counters stage is predict, then move: how many of the second number fill the ten, then the total (`[toTen, a + b]`). It mirrors a "see" item with its picture. The engine still takes one `firstTryCorrect` per item; the app counts it right only if both parts were right first try ([app.md](app.md), Interpretation 1).

32. **Subtracting across 10 is three skills, one method each (fidelity round 1, rules R76 to R83).** Take to ten ("the make 10 strategy") keeps the id `g1-subtract-across-10` and its progress; take from ten (`g1-subtract-from-ten`) and the missing part (`g1-subtract-missing-part`) follow in that order. "Secure" is the engine's own signal: the next method opens once every support stage of the one before has passed the accuracy gate (`prerequisiteStage: 'missing'`), so a child takes one method through counters, blank, numerals and missing before meeting the next. No new rule, no timing, no new count. The order after the first is inferred in the rule book and is **judgement**.
33. **Two parts to the total before a missing part (fidelity round 1, rules R103 to R105).** `k-join-to-5` and `k-join-to-10` ask the total of two parts; each split skill of the same range opens once its join passes counters (the usual rule). A grade 1 profile places them like every kindergarten skill, so a new grade 1 child has four Bond builder placement sets (16 questions): a session holds 12 to 15, and the rest continue next session.
34. **A double is never the first bond (rules R68, R137).** In every plan, the first question of a stage the child has never answered is not a double (equal parts), whatever its kind: grade 1 placement, warm-up padding, a delayed check or practice. "Never answered" means no scored answer and no delayed check on that stage, no placement answer if it is the skill's first stage, and no question of that stage earlier in the same plan. Such a question is redrawn until it is not a double (and not the item just before it), when the skill has any other fact (after 50 draws that are all doubles, which only a broken random source gives, the skill's first fact that is neither is taken, so planning always ends); so a new grade 1 child's first Bond builder question is never 1 + 1. The one exception is an item brought back one stage lower after two misses: the child has met that very item already. Only the first question of such a stage; later questions are drawn as before. What this does not do: it does not order bonds from easy to odd (R68's "expanded form first" beyond doubles is not built). Tested by a seeded simulation through the planner and `recordAnswer` over new kindergarten and grade 1 children and saves from before the joins, a month of every game each ([joins.test.ts](../src/engine/joins.test.ts)).
35. **Saves from before round 1.** They load without quarantine: the new skills are filled in by `ensureSkills` and opened at once if their prerequisites are already met (a kindergarten child past `k-see-to-5` counters gets `k-join-to-5`; a child already secure in take to ten gets take from ten); skills already open stay open; a grade 1 save places joins it never answered. A dropped item of take from ten or missing part stored under `g1-subtract-across-10` is no longer one of its facts and is dropped, as any invalid drop is. Tested in [methods.test.ts](../src/engine/methods.test.ts) and [joins.test.ts](../src/engine/joins.test.ts).
36. **A try-out's skill model** ([tryout.ts](../src/engine/tryout.ts)). Built from nothing but the profile id, so the child's real state is not an input. It is the skill's own grade (a kindergarten skill at grade K, so no grade 1 placement comes in; a grade 1 skill at grade 1, even for Rex). Every ancestor's stages, and the chosen skill's stages before the chosen one, are `mastered` (dated today, `masteryAwarded` true for ancestors), so no check is due; the chosen stage is `practice`; every other skill is locked with no placement. The ordinary planner then plans a normal practice session whose focus is the chosen stage, with every third question review from the game's other open stages (the mastered ones). `planSession`, the unlock rules and `recordAnswer` are unchanged; answers in a try-out score as usual on the throwaway. Tested for every skill and stage in both profiles in [tryout.test.ts](../src/engine/tryout.test.ts).
37. **Adding across 10 the other way is its own skill (issue #10, rules R72; owner decisions 2026-11-11).** `g1-add-across-10-other-way` breaks the first number to fill the second's ten (9 + 6: 9 as 4 and 5). Its facts are `add` facts with `split: 'first'` (a and b from 2 to 9 across 10, not a double, the part moved 10 − b at most 5, `OTHER_WAY_MOST_MOVED`: 26; owner decision 2026-11-11), keyed `add:9+6:split-first`, so they are never the first way's (`add:9+6`, unchanged). Its expected answers: counters `[10 − b, a + b]`, blank and numerals `[a + b]`, missing `[a]` (the number broken, ☐ + 6 = 15); `makeTen` is `{ split: 'first', toTen: 10 − b, rest: a − toTen }`. It opens with `prerequisiteStage: 'missing'` on `g1-add-across-10`. It is the last skill in `SKILLS` (owner decision, 2026-11-11), so `focusStage`, which picks the furthest-listed skill with a stage in practice, makes it the session's focus once it opens; the review slots may ask the first way (one way per question, owner decision). While any stage of it is in practice, the other Make-ten mover skills still in practice (subtracting, the next ten) lose the focus slots: they are asked only in the review slots (every third question, shared with every other open stage of the game) until the other way's stages are through their gates. That is an accepted consequence of the owner's order decision (2026-11-11). What else reads the list's order: the try-out list and the adult summary (it is listed last), `dueChecks` (the order due checks are offered), `refreshUnlocks` and `ensureSkills` (order-free: a prerequisite is read from the gate record), and the key order of a new child's saved skill records, which `restoreMastery` walks when it gives back creatures missing from a collection. A mastery creature is chosen by how many the child has already earned, never by a skill's place in the list, so moving a skill changes no creature an existing skill earns (tested in [collection.test.ts](../src/rewards/collection.test.ts)). A save holding a fact no longer asked (none exists: the six were never shipped) lets that dropped item go on load. Saves from before it load: `ensureSkills` adds its record, locked, or open at counters for a child already secure in the first way; nothing else changes. If the first way slips after the other way has opened (a failed delayed check on any of its stages), the other way stays open with its progress, as each later subtracting method does when the one before slips; only the stage that slipped goes back to practice. **A grade complete before it is not complete after it**: the new skill is untouched, so `adultSummary().gradeComplete` turns false for a grade 1 child who had every skill solid, until it is mastered (every earned reward stays). Tested in [other-way.test.ts](../src/engine/other-way.test.ts).
38. **Kindergarten quantities to 100** (issue #13; owner decisions 2026-11-11: two skills after the teens, 21 to 50 then 51 to 100, flashed down to a floor of 1 second). `k-see-21-to-50` needs `k-teens` and `k-see-51-to-100` needs `k-see-21-to-50`, each met at counters (the usual rule). No speed stage (kindergarten speed is within 5 only). Their frame is `frames-to-100`; their flash steps 3 s, 2 s, 1.5 s, 1 s by the usual rule and stops there (`shortestFlashMs: 1000`; the 3 s start is judgement). Never a multiple of ten is judgement (a quantity is tens and 1 to 9 ones, as a teen is 10 and 1 to 9). What two more kindergarten skills do (tested in [quantities.test.ts](../src/engine/quantities.test.ts)):
    - **Grade 1 placement**: a new grade 1 child places ten kindergarten skills, six of them in Flash frame (24 placement questions there, over two sessions); the two new ones come last. A grade 1 save whose placement was all done finds both new skills pending, so Flash frame opens with their placement sets (`suggestedGame` puts a pending placement first).
    - **Grade complete**: a kindergarten or grade 1 profile complete before is not complete after, until the two new skills are mastered (a grade 1 child must place them first). With them mastered, each grade is complete again.
    - **Saves from before** load without quarantine; the two skills are filled in locked, and a kindergarten child already past the teens finds 21 to 50 open.
39. **A failed placement keeps the teaching order** (owner-accepted decision, 2026-11-11: the owner has delegated such decisions to the orchestrator's recommendations and is told of each; found in review of issue #13). Placement used to open a failed skill at counters whatever its prerequisites, so a grade 1 child who failed a chain (6 to 10 and 1 to 5, or 21 to 50 and 51 to 100) had every skill of it open at once, and the session's focus (the furthest open skill) went to the last of them first: with grade 1 work done, 51 to 99 before 21 to 49. Now a failed placement opens nothing itself: the skill stays locked with its placement `failed`, and `refreshUnlocks` opens its counters stage as it does for any skill, at once if its prerequisites are met (`prerequisiteMet`, at the skill's own `prerequisiteStage`), otherwise once they are. It applies to every placed kindergarten skill (the existing chains included: 6 to 10 waits for 1 to 5, more to 10 for 6 to 10, the teens for more to 10, the joins and splits for theirs). A passed placement is unchanged: it shows the skill, so it is placed whatever its prerequisites. The rule acts only at the moment a placement fails, including a full set still pending in a save, which is settled on load (that skill was locked anyway). Nothing re-locks: a save in which failed skills are already open loads with them open, unchanged (tested in [placement-order.test.ts](../src/engine/placement-order.test.ts)). What it does to a grade 1 child who fails every placement (measured in review, and the start tested in [hub.test.ts](../src/app/hub.test.ts)): the start is the same as a new kindergarten child's, Flash frame only, practising `k-see-to-5` counters. Before that, while Bond builder still has placement pending, its placement session (day 4 in the review's run) is 3 placement questions and 11 unscored warm-ups. Once its placements have failed, Bond builder leaves the hub until `k-join-to-5` opens, which happens when `k-see-to-5` passes counters.
40. **"Played" means a finished session (issue #31).** `lastPlayedDay` is written only by `finishSession`, beside `sessionsFinished` and `lastSessionDay`: it is the one place the engine records a session and its game, and a session the child leaves part-way is not a turn. Answers alone do not count. A try-out writes nothing (Interpretation 36). Tested in [last-played.test.ts](../src/engine/last-played.test.ts).

## Known limits

- **Checks are asked only in the game they belong to.** A due Bond builder check waits until Bond builder is played. `suggestedGame` mitigates this by suggesting the game with the most overdue check first.
- **Checks still come late when many fall due.** A session asks at most one check, so checks queue. In the simulation with 17 skills, a grade 1 child who answers everything right has half its checks 8 or more days past their due day (5 under the rule before #25, which served Flash frame and Bond builder first and left Make-ten mover's waiting) and 14 at worst; a child right 85% of the time has 1 day at the median and 9 at worst. Checks at +1, +3 and +7 days are the design; these are later than that.
- **A due check still beats a game's turn.** Step 2 of `suggestedGame` comes before the turns of step 3, so a game whose checks are due day after day is suggested day after day. A kindergarten child right 85% of the time may wait up to 66 days for Bond builder (102 under #25), and a grade 1 child right 85% of the time who fails every placement may get as few as 6 Bond builder sessions in 90 days (11 under #25). The child can still pick Bond builder on the hub.
- **A finished game still gets its turn.** Step 3 goes round every open game, including one whose stages are all mastered, where a session is review only. That is why a grade 1 child finishes later than under #25: one day for the always-right child, 13 on average for an 85% child. It grows with the number of games: with a fourth game (Match maker, #14, measured on a scratch merge) the always-right child finishes on day 160 against 155 under #25, and the 85% children on day 439.4 against 394.4 on average. Measured on scratch only, not built: taking turns among the open games with a stage not mastered (all open games when none has) brings the always-right child back to day 145 (155 with the fourth game) and the 85% mean to 371.3 (379.6), with the same kindergarten and failed-placement results. Whether to change the rule so is the owner's decision.
- **Part-finished checks restart at midnight.** Answers toward a check carry over only within the calendar day they were given.
- **One visible difference.** A speed-stage check flashes at 500 ms, which can differ from that stage's current practice duration.
- **Not decided or not built here:**
  - the hub's behaviour when everything under the cap is mastered (ADR 0001 leaves this open);
  - **transfer probes**, the adult gate and the grade-setting screens, which belong to the UI;
  - rewards, creatures and theme; the engine only emits events (they live in the app, see [app.md](app.md)).
