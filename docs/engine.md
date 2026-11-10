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
| `finishSession(state, game, now)` | Ends a **session**. Returns `{ state, events }` with `sessionFinished`. |
| `planSession(state, game, now, rng)` | The ordered steps of one session: questions and one play break. |
| `unlockedGames(state)` | Games the hub may show. |
| `suggestedGame(state, now)` | Today's highlighted game, or null. |
| `dueChecks(state, now)` | **Delayed checks** due now, most overdue first. |
| `flashDurationMs(state, skill, stage)` | The current **flash** duration for a skill stage. |
| `isStageOffered(state, skill, stage)` | Whether a skill stage can be played now. |
| `adultSummary(state, now)` | Per skill: untouched, shaky or solid, plus the true stage and check state. |
| `serialize` / `deserialize` / `migrate` | Versioned JSON saves. |
| `createLocalStorageAdapter(storage?, prefix?)` | Saves under `funtimemath:profile:<id>`, one key per **profile**. |
| `createMemoryAdapter()` | In-memory saves for tests and previews. |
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
  kind: 'practice' | 'check' | 'placement';
  muted: boolean;
  responseMs: number;         // recorded only; never used in a decision
}
```

### Events

`recordAnswer` and `finishSession` return events for the reward layer. The engine implements no rewards and no theme.

- `{ type: 'sessionFinished', game, day }`: every finished session, whatever the score. Earns an **egg**.
- `{ type: 'skillMastered', skill, day }`: every stage of the skill is **mastered**. Earns a **mastery creature**. Emitted once per skill per profile.

### QuestionSpec

Plain data for one question: `skill`, `stage`, `kind`, `itemKey`, `fact` (the numbers), `frame` (`five-frame`, `ten-frame`, `two-ten-frames`, `tens-and-ones` or null), `showCounters`, `flashMs` (null if the picture stays), `equation` (`none`, `numerals` or `missing-part`), `expected` (answer parts in order), `needsHearing`, `hints`, `makeTen` (for addition across a ten: `{ split: 'second', toTen, rest }`) and `droppedFrom`.

## DEFAULTS

All tunable numbers live in [config.ts](../src/engine/config.ts).

| Key | Value | Meaning |
| --- | --- | --- |
| `windowSize` | 10 | Recent scored first tries the accuracy gate looks at |
| `passCount` | 9 | Correct needed in the window |
| `checkOffsetsDays` | [1, 3, 7] | Calendar days after the gate day when checks fall due |
| `checkLength` | 4 | Questions per delayed check and per placement set |
| `checkPassCount` | 3 | First-try correct needed to pass a check or placement set |
| `sessionLength` | 12–15 | Questions per session |
| `flashDurationsMs` | [3000, 2000, 1500, 1000, 500] | Flash display durations, longest first |
| `flashStepDown` | 5 of 5 | Correct at the current duration to step shorter |
| `flashStepUp` | 2 of 3 | Misses at the current duration to step longer |
| `maxChecksPerSession` | 2 | Delayed checks woven into one session |
| `reviewEvery` | 3 | Every 3rd practice question is review |
| `prerequisiteStage` | `missing` | A prerequisite skill counts as met once this stage passes its accuracy gate |

## Rules as implemented

### Skills and stages

The skill maps in [skills.ts](../src/engine/skills.ts):

| Id | Grade | Game | Prerequisites | Speed |
| --- | --- | --- | --- | --- |
| `k-see-to-5` | K | flash-frame | none | yes |
| `k-see-6-to-10` | K | flash-frame | k-see-to-5 | no |
| `k-more-to-10` | K | flash-frame | k-see-6-to-10 | no |
| `k-split-to-5` | K | bond-builder | k-see-to-5 | yes |
| `k-split-to-10` | K | bond-builder | k-split-to-5, k-see-6-to-10 | no |
| `k-teens` | K | flash-frame | k-more-to-10 | no |
| `g1-pairs-to-10` | 1 | bond-builder | k-split-to-10 | yes |
| `g1-see-to-20` | 1 | flash-frame | k-teens | no |
| `g1-add-across-10` | 1 | make-ten-mover | g1-pairs-to-10, k-teens | no |
| `g1-subtract-across-10` | 1 | make-ten-mover | g1-add-across-10 | no |
| `g1-next-ten` | 1 | make-ten-mover | g1-add-across-10 | no |
| `g1-add-across-next-ten` | 1 | make-ten-mover | g1-next-ten | no |

A kindergarten profile has the K skills. A grade 1 profile has all of them; the K skills are placed first.

Every skill has the **stages** counters → blank → numerals → missing. A skill where the **speed stage** applies adds `fast` after `missing`.

How each stage shows a fact:

- **counters**: the frame with counters. Flash frame skills flash it.
- **blank**: a blank frame; the quantity is only spoken, so `needsHearing` is true.
- **numerals**: numerals only, no frame.
- **missing**: an equation with a missing part.
- **fast**: counters flashed at the current flash duration.

When the picture is shown, a "see" item asks how many and then how many more make the target (`expected: [count, target − count]`). Otherwise it asks only how many more.

### Grade caps

Each skill's items are a finite list of facts (`factsForSkill`). Tests check every fact at every stage, and 300 seeds per skill stage, against the caps:

- K: every number within 10. Teens appear only as 10 and n (11 to 19).
- Grade 1: every number within 20. The exceptions are next-ten items (21–99 to the next ten, at most 100) and single-digit additions across the next ten (sum at most 100).

Make-ten items split the second addend first: 8 + 6 shows `toTen: 2, rest: 4`.

### Recording answers

- Only `firstTryCorrect` counts. A fixed second try is still a miss.
- **Voice gate**: an answer to a must-hear question (the blank stage) given while muted is not scored. The state is unchanged and `scored` is false.
- Practice answers count only for a stage that `isStageOffered`. Check answers count only when that stage's check is due today. Placement answers count only while placement is pending. Anything else returns `scored: false` and leaves the state unchanged.
- **Second miss**: if the first try was wrong and `secondTryCorrect` is `false`, that item (skill and item key) is shown one stage lower. The skill stage does not move. When that stage's practice is next planned, the dropped item comes first, marked `droppedFrom`. A correct first try at the lower stage returns it to its own stage. Another second miss lowers it again. Nothing drops below counters.
- `responseMs` is kept (the last 10 per stage) for the adult view and used for nothing else.

### Accuracy gate

A stage passes when its last 10 scored practice first tries include at least 9 correct. It needs 10 answers, and there is no streak rule. Older answers age out of the window.

Passing has these effects at once:

- the stage becomes `awaitingChecks` and the gate day is recorded;
- the next stage opens;
- every skill whose prerequisites are now met opens at its first stage.

Progression does not wait for delayed checks.

Practice answers on a stage already through the gate still roll through its window, but cannot change its status. Only a delayed check can send a stage back.

### Order rule

The numerals, missing and fast stages are offered only after the skill's counters stage has passed its gate (`gatePassedEver`). The unlock chain already guarantees this; `isStageOffered` enforces it as well. A test plays 40 random sessions and checks the rule holds.

### Delayed checks

- Check n falls due on the local calendar day `gateDay + [1, 3, 7][n−1]`, and never on the same day as the previous check of that stage. The due day is `max(gateDay + offset, lastCheckDay + 1)`. After an absence, overdue checks come on return, one per day per skill stage, in order.
- Calendar days come from the injected clock in the device's time zone. 23:59 and 00:01 are on different days. Daylight-saving changes do not shift days. Tests run in America/New_York.
- A check is 4 unhelped questions (`hints: false`) and passes at 3 or more first-try correct. It looks like an ordinary question.
- A check can be finished in a later session on the same day. Partial answers from an earlier day are discarded, and the check starts again.
- When all three checks pass, the stage is `mastered`. When every stage of a skill is mastered, `skillMastered` is emitted, once per skill.
- A failed check is a **slip**:
  - the stage returns to `practice`;
  - its window is cleared and its checks reset;
  - the slip is counted.
  Later stages and dependent skills stay open, and nothing earned is touched. Passing the gate again schedules fresh checks from the new gate day.
- Check answers do not enter the accuracy window or move the flash duration.

### Grade 1 placement

A grade 1 profile places each kindergarten skill the child has never answered:

- **The set**: one set of 4 unhelped questions at the counters stage.
- **Pass** (3 or more right): every stage, including `fast`, is treated as through the accuracy gate today. Delayed checks still fall due at +1, +3 and +7 for each stage.
- **Fail**: the skill opens for practice at the counters stage.

Grade 1 skills open once their prerequisites are met.

### Flash timing

Each skill stage keeps a duration index into `[3000, 2000, 1500, 1000, 500]` ms, starting at 3000. Only practice first tries move it:

- 5 correct out of the last 5 at the current duration → one step shorter.
- 2 misses in the last 3 at the current duration → one step longer.
- Each step clears the record, so each duration is earned afresh. The duration never goes past either end.

Pictures flash at the counters stage of Flash frame skills, and at the `fast` stage of every speed skill. At the `fast` stage, only first tries given at 500 ms enter the accuracy window. "Fast" means passing the gate at the shortest duration. The answer itself is never timed.

### Session planning

`planSession(state, game, now, rng)` returns `{ game, steps }`. Each step is `{ type: 'question', question }` or `{ type: 'playBreak' }`.

1. Length: a uniform draw from 12 to 15 questions.
2. Due delayed checks for this game's skills come first: at most 2 checks, the most overdue first. Each adds its remaining questions. A fast-stage check flashes at 500 ms; other checks use the stage's current duration.
3. Pending placement sets for this game's skills come next.
4. The rest is practice. The focus is the lowest open practice stage of the furthest-unlocked skill (in teaching order) for this game. Every 3rd practice question is review, drawn uniformly from the game's other open stages: earlier passed stages, slipped stages, and other stages still in practice. If no focus exists, every practice question is review. The same item is not shown twice in a row (best effort).
5. One play break goes after `floor(n / 2)` questions.

The same state, clock and seed always give the same plan.

### Games

- `unlockedGames`: a game is open when any of its skills, in the profile's grade, has an offered stage or a pending placement. Make-ten mover has no kindergarten skills, so it never opens for kindergarten.
- `suggestedGame`: the first open game, in game order, with a due check or pending placement. Otherwise, the game holding the least-advanced open skill, measured as the share of the skill's stages through the gate. Ties go to game order.

### Adult summary

For each skill of the grade, a rating:

- **solid**: every stage is mastered.
- **untouched**: no scored answer on any stage, and no placement answer.
- **shaky**: anything else. That covers in practice, awaiting checks, slipped, and placed but awaiting checks.

Each skill also shows its placement status, whether its mastery creature was earned, and for each stage:

- status, and correct out of the window;
- gate date, checks passed, next check date, and whether a check is due now;
- date mastered;
- slips, and date of the last slip;
- current flash duration and number of scored answers.

### Persistence

- A save is the `ChildState` as JSON with `version: 1`.
- `migrate(raw)` checks `version`, refuses saves from a newer app, and applies `MIGRATIONS[from]` one version at a time. Each step must raise `version` by exactly 1.
- It then validates the profile and grade, drops skill ids no longer in the map, and fills in skills and stages added since the save was written.
- The localStorage adapter refuses a save stored under another profile's key.

## Simulated children

[simulation.test.ts](../src/engine/simulation.test.ts) runs 4000 simulated children per accuracy on `k-see-to-5` counters. Each child practises up to 40 questions. Children who pass the gate then play one session a day for 28 days: any due check first, then 13 practice questions if the stage is back in practice after a slip.

| Accuracy | Gate within 40 | Mastered, given the gate (28 days) | Mastered with no slip, given the gate | Mastered overall |
| --- | --- | --- | --- | --- |
| 50% | 0.134 | 0.054 | 0.021 | 0.007 |
| 70% | 0.726 | 0.803 | 0.284 | 0.583 |
| 90% | 0.999 | 1.000 | 0.850 | 0.999 |

A 50% child almost never reaches mastered (0.7%).

A 70% child often gets through the 9-of-10 window within 40 questions, because 31 overlapping windows give many chances. Most such children then slip: only 28% pass all three checks first time. With daily play, though, they can retry their way to mastered within four weeks (58% overall). That is the bar working as designed, but it is worth watching when tuning.

## Interpretations

Where docs/design.md was silent or ambiguous, these choices were made.

1. **Kindergarten skill 4 is two tracked skills.** "Split totals to 5, then to 10 (speed stage only within 5)" became `k-split-to-5` (with speed) and `k-split-to-10` (without), so the speed stage applies cleanly per skill.
2. **Game for each skill.** Teens and see-to-20 are in Flash frame (on two ten frames). All pairs to 10 is in Bond builder. All grade 1 adding and subtracting across a ten, next ten and across the next ten are in Make-ten mover.
3. **Prerequisite graph.** The design gives the order but not the prerequisites. They are in the table above.
4. **When a prerequisite is met.** It is met once the prerequisite's `missing` stage passes its accuracy gate. Its speed stage and delayed checks are not required. This is configurable as `DEFAULTS.prerequisiteStage`. As a result, a kindergarten child plays only Flash frame until `k-see-to-5` reaches the missing stage.
5. **Every skill has all four support stages.** The speed stage is a fifth stage, `fast`, after `missing`.
6. **What each stage shows.** This is listed under "Skills and stages" above.
7. **Only the blank stage needs hearing.** At that stage the quantity is given only by voice. Every prompt is spoken, but elsewhere the picture or numerals carry the numbers.
8. **Fact ranges per skill:**
   - see to 5: counts 1–5;
   - see 6 to 10: counts 6–10;
   - more to 10: counts 1–9;
   - split to 5: totals 2–5, parts 1 to total−1;
   - split to 10: totals 6–10, parts 1 to total−1;
   - teens: 11–19;
   - pairs to 10: totals 1–10, parts 0 to total;
   - see to 20: counts 11–19;
   - add across 10: a and b from 2 to 9, with a + b ≥ 11;
   - subtract across 10: totals 11–18, take 2–9, difference under 10, three methods;
   - next ten: 21–99, not multiples of 10;
   - add across the next ten: a from 21 to 89, not a multiple of 10, b from 2 to 9, crossing the ten (ones of a + b ≥ 11).
9. **"Within 100" means every number is at most 100.** The design's example 97 + 7 = 104 goes past 100, so it is never generated; the largest sum is 98. **The owner should confirm this.**
10. **Not built yet:** "split either number" (the later, deeper make-ten stage) and equal-groups seeing. The design says equal groups is not tracked.
11. **A second miss is within one presentation.** It means the first try was wrong and the fix (with the model in view) was also wrong. The game signals it with `secondTryCorrect: false`, an optional field on top of the brief's answer fields. The dropped item returns home after a correct first try at the lower stage. Drops do not apply to checks or placement. The alternative reading, two first-try misses on the same item on different occasions, was not chosen.
12. **Placement uses counters-stage questions.** This respects the numerals-after-counters order rule. A placement set is unhelped, 4 questions, and passes at 3 correct, like a check.
13. **Which kindergarten skills are placed.** A grade 1 profile places only the kindergarten skills the child has never answered. A new Sparkle places all of them; a promoted Rex places only untouched ones. Placement sets are not limited by `maxChecksPerSession`.
14. **`setGrade('K')` on a grade 1 profile** keeps the grade 1 records and hides them.
15. **The speed stage counts only at 500 ms.** Its accuracy window takes only first tries given at the shortest flash. Kindergarten skills keep their kindergarten speed rule inside a grade 1 profile.
16. **The flash rule:** 5 of 5 to step shorter, 2 misses in the last 3 to step longer, and the record clears on each step. It is kept per skill stage and moved only by practice answers. Fast-stage checks flash at 500 ms; other checks and placement use the current duration.
17. **Check timing details.**
    - A check's due day is `max(gateDay + offset, lastCheckDay + 1)`.
    - Partial check answers are kept within a calendar day and discarded on a new day.
    - Check answers given when no check is due are not scored.
18. **At most 2 delayed checks per session.** After a grade 1 placement passes, up to 26 stage checks can fall due on the same day; this leaves room for practice. The rest wait for a later session the same day or a later day. Each skill stage still gets at most one check per calendar day.
19. **Short sessions are allowed when nothing else exists.** A session is shorter than 12 only when the model has nothing else for that game. Example: grade 1 Bond builder during placement has 8 placement questions and nothing open to practise yet.
20. **Focus and review.** The focus is the furthest skill's lowest practice stage. Review is every 3rd practice question, drawn uniformly from the game's other open stages. That pool includes slipped stages and earlier speed stages still in practice.
21. **`suggestedGame`** prefers due checks or placement, then the least-advanced open skill by share of stages through the gate.
22. **When `skillMastered` fires.** It needs every stage mastered, and fires once per skill per profile. A stage reaching mastered emits no event.
23. **Adult summary** definitions are as above. A placed skill awaiting checks is shaky.
24. **`finishSession` always emits `sessionFinished`,** even for a session with no answers.
25. **Answers for a locked or not-offered stage are not scored.**
26. **Load is forgiving where it is safe.** Unknown skill ids in a save are dropped on load, and missing skills are recreated as new.

## Not decided or not built here

- The hub's behaviour when everything under the cap is mastered (ADR 0001 leaves this open).
- **Transfer probes**, the adult gate and the grade-setting screens: these belong to the UI.
- Rewards, creatures and theme: the engine only emits events.
