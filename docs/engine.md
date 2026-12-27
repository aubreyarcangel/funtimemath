# Skill model and mastery engine

Code: [src/engine/](../src/engine/). Words in **bold** are defined in [CONTEXT.md](../CONTEXT.md). The rules come from [design.md §2–3](design.md) and the [ADRs](adr/). Where the design was silent, the simplest rule was chosen and listed under [Interpretations](#interpretations).

The engine is pure TypeScript with no UI. Every function takes a serialisable `ChildState` and returns a new one; nothing is mutated. The clock is passed in as `now` (epoch milliseconds) and randomness as `rng` (a `() => number` in [0, 1)). Nothing inside calls `Date.now()` or `Math.random()`.

## Public API

Import from `src/engine` (the `index.ts` barrel).

| Function | What it does |
| --- | --- |
| `createChildState(profileId, grade?)` | A new **skill model** for `rex` (grade K), `sparkle` (grade 1), or a made profile `p1`, `p2` and so on (grade K unless given). |
| `setGrade(state, grade)` | The only way a grade changes. Adds the new grade's skills; removes nothing. |
| `recordAnswer(state, answer, now)` | Scores one answered item. Returns `{ state, events, scored }`. |
| `finishSession(state, game, now)` | Ends a **session** and records today as the day `game` was last played. Returns `{ state, events }` with `sessionFinished`. |
| `settleClock(state, now)` | Call when a profile is opened: re-dates any day stored under a wrong, future clock to today. |
| `planSession(state, game, now, rng)` | The ordered steps of one session: questions with their meta, and one play break. |
| `unlockedGames(state)` | Games the hub may show. |
| `suggestedGame(state, now, playable?)` | Today's highlighted game among the unlocked games in `playable` (default: every game), or null. |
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
- `expected` (answer parts in order) and `needsHearing`.

`expected` is where a question's answer parts are worked out (issue #69), and the runner marks taps against it. A game draws and says the maths from its own pictures. [answers.test.ts](../src/games/answers.test.ts) holds every game to `expected`, for every skill, fact and stage, through its spoken lines, part by part: the game can present the question; it asks each part as a question; after a second miss on a part the first line it says is exactly "It's X." for that part's X, and the maths it restates with it holds X; the celebration holds every part; and every sum, difference and bond said with an answer or in a celebration is true. It does not check the drawn maths, Match maker's first part (a row chosen), or Flash frame's "It's X." line, which reads `expected` itself.

Each game also refuses, in `canPresent`, a question it disagrees with, so a wrong rule here shows no question rather than teaching a wrong answer. In Make-ten mover the answer is stated twice, by design: the engine names it once (`expected`), and the game names the answer it says once (`answersSaid`). The game's statement repeats the engine's rules for which part each stage asks, because where the answer box sits is the game's own knowledge; the part that fills the ten (`toTen`), five and five's bottom rows (`left`) and the difference (`layoutTakeAcrossTen`, `layoutTakeWithin100`) are worked out by the picture's layout; the boxes to the next ten (`more`, which `layoutTensAndOnes` only range-checks), the shifted bonds (`shiftValues`, from the layout's `total`), a sum and the number asked at the missing stage are worked out by the game itself. `canPresent` refuses a question on which the two disagree, part by part or in count, and the sweep checks every question the engine builds. Bond builder's `canPresent` still recomputes its one part (its own sum or difference) and compares; Flash frame's and Match maker's check only how many parts there are.

Why the answer is stated twice, and why "only the engine computes the answer" was tried and dropped: [ADR 0011](adr/0011-make-ten-mover-states-its-answer-beside-the-engines.md).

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
| `placementLength` | 4 | Questions per grade 1 placement set, and in a skill's opening questions |
| `placementPassCount` | 3 | First-try correct needed to pass a placement set |
| `sessionLength` | 12–15 | Questions per session |
| `flashDurationsMs` | [3000, 2000, 1500, 1000, 500] | Flash display durations, longest first |
| `flashStepDown` | 5 of 5 | Correct at the current duration to step shorter |
| `flashStepUp` | 2 of 3 | Misses at the current duration to step longer |
| `maxChecksPerSession` | 1 | Delayed checks woven into one session |
| `maxOpeningsPerSession` | 2 | Most skills whose opening questions one session asks |
| `struggleBelow` | 7 | Below this many right of the last `windowSize`, a skill that builds on a marked one is going badly |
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
| `k-compare-to-5` | K | match-maker | k-see-to-5 | no |
| `k-compare-to-10` | K | match-maker | k-compare-to-5, k-see-6-to-10 | no |
| `k-balance-to-5` | K | steady-scale | k-join-to-5, all four support stages (`prerequisiteStage: 'missing'`) | no |
| `k-balance-to-10` | K | steady-scale | k-balance-to-5, k-join-to-10, all four support stages (`prerequisiteStage: 'missing'`) | no |
| `g1-pairs-to-10` | 1 | bond-builder | k-split-to-10 | yes |
| `g1-see-to-20` | 1 | flash-frame | k-teens | no |
| `g1-compare-to-20` | 1 | match-maker | k-compare-to-10, g1-see-to-20 | no |
| `g1-add-across-10` | 1 | make-ten-mover | g1-pairs-to-10, k-teens | no |
| `g1-subtract-across-10` | 1 | make-ten-mover | g1-add-across-10 | no |
| `g1-subtract-from-ten` | 1 | make-ten-mover | g1-subtract-across-10, all four support stages (`prerequisiteStage: 'missing'`) | no |
| `g1-subtract-missing-part` | 1 | make-ten-mover | g1-subtract-from-ten, all four support stages (`prerequisiteStage: 'missing'`) | no |
| `g1-next-ten` | 1 | make-ten-mover | g1-add-across-10 | no |
| `g1-add-across-next-ten` | 1 | make-ten-mover | g1-next-ten | no |
| `g1-shift-a-ten` | 1 | make-ten-mover | g1-next-ten, k-see-21-to-50 | no |
| `g1-subtract-within-100` | 1 | make-ten-mover | g1-subtract-across-10, g1-next-ten | no |
| `g1-balance-to-20` | 1 | steady-scale | k-balance-to-10, g1-add-across-10 | no |
| `g1-add-across-10-other-way` | 1 | make-ten-mover | g1-add-across-10, all four support stages (`prerequisiteStage: 'missing'`) | no |
| `g1-add-across-10-five-and-five` | 1 | make-ten-mover | g1-add-across-10-other-way, all four support stages (`prerequisiteStage: 'missing'`) | no |
| `k-forms-to-5` | K | many-ways | k-join-to-5 | no |
| `k-forms-to-10` | K | many-ways | k-forms-to-5, k-join-to-10 | no |
| `k-forms-teens` | K | many-ways | k-forms-to-10, k-teens | no |
| `k-story-to-5` | K | story-boxes | k-split-to-5 | no |
| `k-story-to-10` | K | story-boxes | k-story-to-5, k-split-to-10 | no |
| `g1-story-to-20` | 1 | story-boxes | k-story-to-10, g1-subtract-across-10 | no |
| `g1-story-change` | 1 | story-boxes | g1-story-to-20 | no |
| `g1-story-start` | 1 | story-boxes | g1-story-change | no |
| `k-cut-bars` | K | equal-cuts | k-split-to-5 | no |
| `k-cut-squares` | K | equal-cuts | k-cut-bars | no |
| `g1-cut-circles` | 1 | equal-cuts | k-cut-squares | no |
| `k-bridge-to-10` | K | bridge-builder | k-split-to-10 | no |
| `g1-bridge-to-20` | 1 | bridge-builder | k-bridge-to-10, g1-add-across-10 | no |
| `g2-forms-two-digit` | 2 | many-ways | k-forms-teens, k-see-21-to-50 | no |
| `g2-shift-a-ten-to-100` | 2 | make-ten-mover | g1-shift-a-ten, k-see-51-to-100 | no |
| `g2-three-addends` | 2 | make-ten-mover | g1-add-across-10 | no |
| `g2-add-tens` | 2 | bond-builder | k-join-to-10, k-see-51-to-100 | no |
| `g2-subtract-tens` | 2 | bond-builder | g2-add-tens | no |
| `g2-add-two-digit` | 2 | make-ten-mover | g2-add-tens, g2-forms-two-digit | no |
| `g2-add-two-digit-regroup` | 2 | make-ten-mover | g2-add-two-digit, g1-add-across-10 | no |
| `g2-add-three-two-digit` | 2 | make-ten-mover | g2-add-two-digit-regroup | no |
| `g2-subtract-two-digit` | 2 | make-ten-mover | g2-subtract-tens, g2-shift-a-ten-to-100 | no |

A kindergarten profile has the K skills. A grade 1 profile has all of them; the K skills are placed first.

Every skill has the **stages** counters → blank → numerals → missing. A skill where the **speed stage** applies adds `fast` after `missing`. The comparing skills (Match maker) have the counters stage only (Interpretation 41), and so do Many ways' three (Interpretation 46). Steady scale's three have counters, numerals and missing (Interpretation 47). Story boxes' five have counters and numerals (Interpretation 48). Equal cuts' three have the counters stage only (Interpretation 49). Bridge builder's two have counters and numerals (Interpretation 50).

How each stage shows a fact:

- **counters**: the frame with counters. Flash frame skills flash it.
- **blank**: a blank frame; the quantity is only spoken, so `needsHearing` is true.
- **numerals**: numerals only, no frame.
- **missing**: an equation with a missing part.
- **fast**: counters flashed at the current flash duration.

When the picture is shown, a "see" item asks how many and then how many more make the target (`expected: [count, target − count]`). Otherwise it asks only how many more.

A join (two parts, `a` and `b`) asks the total at every stage (`expected: [a + b]`).

When the picture is shown, an addition across a ten (`add`, `add-across`) asks how many of the second number fill the ten and then the total (`expected: [toTen, a + b]`, with `toTen` = 10 − a's ones). 8 + 6 expects `[2, 14]`; 87 + 7 expects `[3, 94]`. At blank and numerals it asks the total; at missing, the second number.

A comparison (`compare`: `top` over `bottom`, asked with `ask` "more" or "fewer") asks first which row has more (or fewer), or the same, then how many: `expected: [row, |top − bottom|]`, where `row` is `COMPARE_CHOICE.top` or `.bottom`; a same pair expects only `[COMPARE_CHOICE.same]`. Interpretation 41.

A match of two parts (`forms`: the counters' parts `a` then `b`, `card`, and three `cards` in place order, each a pair of parts) asks first which card has the counters' parts in their order, then the card's blank: `expected: [place, blank]`, where `place` is the right card's `FORMS_PLACE` (first 1, second 2, third 3) and `blank` is `a + b` for a `bond` card (its total blank) and `b` for an `equation` card (`a + ☐ = a + b`) or a `bond-part` card (the total and the first part shown, the second part blank). Interpretation 46.

A statement on a scale (`balance`: a true statement's sides `left` and `right`, each one number or two, a marked `place` among its numbers in reading order, and `instead`, the number written there in a false statement, or null) asks, at the counters and numerals stages, what each side that adds is worth as written, in reading order, then whether the statement is true: `expected: [...sums, verdict]`, where `verdict` is `BALANCE_CHOICE.true` (1) or `.false` (0). At the missing stage it asks the true statement with the marked number blank: what the other side is worth, if it adds, then the missing number. `3 + 2 = 4 + 1` marked on the 4 expects `[5, 5, 1]` at counters, with the trap `3 + 2 = 5 + 1` `[5, 6, 0]`, and `[5, 4]` at missing. Interpretation 47.

### Grade caps

Each skill's items are a finite list of facts (`factsForSkill`). Tests check every fact at every stage, and 300 seeds per skill stage, against the caps:

- K: every number within 10. Teens appear only as 10 and n (11 to 19). Quantities past 20 appear only as tens and 1 to 9 ones (21 to 99, never a multiple of ten), in `k-see-21-to-50` and `k-see-51-to-100`; their missing stage asks the ones (the ADR 0001 amendment).
- Grade 1: every number within 20. The exceptions are next-ten items (21–99 to the next ten, at most 100), single-digit additions across the next ten (sum at most 100), single-digit takes across a ten from 21 to 99 (every number at most 99; the ADR 0001 amendment of 2026-11-12), and shifting a ten (21 to 49, never a multiple of ten; no number over the item's own; the [ADR 0001 amendment for shifting a ten](adr/0001-grade-caps-and-depth-stages.md#amendment-2026-11-12-shifting-a-ten-within-50-issue-11-part-a), 2026-11-12).

Make-ten items split the second addend first: 8 + 6 shows `toTen: 2, rest: 4`. At the counters stage `toTen` is also the first answer part, so `expected[0] + rest = b` (tested). `toTen` is 1 to 8, so the caps hold.

### Recording answers

- Only `firstTryCorrect` counts. A fixed second try is still a miss.
- **Voice gate**: an answer to a must-hear question (the blank stage) given while muted is not scored, and `scored` is false.
- Which answers count:
  - practice: only for a stage that `isStageOffered`;
  - check: only when that stage's check is due today and the stage `isStageOffered`;
  - placement: only while placement is pending, or the skill is at its opening questions;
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

### Skills marked known

`state.marks` holds the skills **marked known** on the grown-up's word (issues #150 and #151, ADR 0013). It is absent when there are none, so a save without marks is the same text as before marks existed. A mark is `grade` (it came with a starting grade or a move up) or `skill` (the skill was marked by itself). `back` is a mark brought back: the skill is not marked now.

- A made profile that starts in a later grade has every skill of the earlier grades marked, with no placement.
- `setGrade` upwards marks every skill of an earlier grade that is not started (no scored answer, no gate passed, no placement). Downwards, it lifts the marks on the skills of the grade the child goes back to. A later grade's skill marked by itself keeps its mark for the way up. If a move would leave every skill marked, the marks on the grade's own skills are lifted, so there is always something to play. It changes no record.
- `markKnown(state, skill)` marks one skill, and the skills that build on it can open. `canMarkKnown` refuses a mastered skill, one marked already, one outside the profile's grades, and one without which nothing would be left to play ([marks.ts](../src/engine/marks.ts)).
- `bringBackSkill(state, skill)` lifts either kind of mark. The skill carries on from the record it had. One never started begins with practice, not opening questions; Sparkle's grade 1 placement, if it was waiting, waits again. What the mark opened stays open.
- A marked skill meets the prerequisites that name it (`prerequisiteMet`), is never offered (`isStageOffered`), and is left out of every plan, unlocked game and suggestion. Its own record stays as it was.
- `adultSummary` gives `marked` for each skill. `gradeComplete` is true when every skill is solid or marked, and at least one is solid.
- `adultSummary` gives `canMark` for each skill, and `bringBack`: the marked skill that may be worth bringing back, the skill struggling, and why. It is there when a skill that names a marked one as a prerequisite is back in practice after a missed check, or has a stage not mastered with fewer than 7 of its last 10 first tries right. It changes nothing.
- Rex and Sparkle get no marks unless a grown-up gives one. Without a `grade` mark, a kindergarten skill they have never answered is placed, as below. For a profile with one, a skill added to an earlier grade later on is marked too.
- On load, a `grade` mark is kept only on a skill of an earlier grade than the profile's.

### The faster pace

`state.pace` is `'faster'` when a grown-up has turned it on (issue #152, ADR 0013), and absent otherwise. `setFasterPace(state, on)` is the only way it changes.

- With it on, a skill that is open and never practised is at its **opening questions** (`isOpening`): 4 unhelped questions at its first stage, before any practice. Nothing is stored until the first is answered; then the skill's placement is pending while its first stage is open, which a grade 1 placement never is.
- The outcome is a placement's, below: 3 or more right passes the practice stages and starts the one track of three checks, the speed stage opens for practice, and a missed check sends the skill back to its first stage. With fewer right, practice starts at the first stage.
- A skill at its opening questions is not practised (`isStageOffered` is false). A session asks them for at most 2 skills, and any questions left over are ordinary practice on those skills.
- For `suggestedGame` they are new work (step 2), not placement (step 1), so they cannot hold back the checks.
- Skills already started never change. Turned off part-way, a skill's opening answers are dropped and it is practised as usual.
- **Simulated** ([pace.test.ts](../src/engine/pace.test.ts)): a made grade 1 profile, always right, one session a day of the highlighted game. Every grade 1 skill is open after 29 sessions with it on and 142 with it off; grade 1 is complete after 70 and 194.

### Grade 1 placement

A grade 1 profile places each kindergarten skill the child has never answered:

- **The set**: one set of 4 unhelped questions at the counters stage.
- **Pass** (3 or more right): the support stages (counters, blank, numerals, missing) count as through the accuracy gate. Delayed checks run on one track per placed skill, on its `missing` stage (`placementTrackStage`: a skill without one, comparing, runs it on counters), at +1, +3 and +7 days.
  - When the track's three checks pass, every support stage becomes mastered.
  - When a track check fails, the skill restarts at the counters stage, as if the placement had failed, and the slip is counted on the counters stage. Skills it already opened stay open.
  - The speed stage, where it applies, opens for practice and is earned normally. When a placed skill slips, the speed stage keeps all its progress (status, window, checks and flash duration). It is just not offered, and its own due check is not asked, until counters passes its gate again.
- **Fail**: the skill opens for practice at the counters stage if its prerequisites are met; otherwise it stays locked and opens at counters by the usual rule once they are (Interpretation 39).

Placing all twelve kindergarten skills brings twelve checks, not one per stage. Grade 1 skills open once their prerequisites are met. The adult summary shows the track (`placementTrack`).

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
3. Pending placement sets for this game's skills, or their opening questions at the faster pace (at most 2 skills).
4. Practice. The focus is the lowest open practice stage of the furthest-unlocked skill (in teaching order) for this game. Every 3rd practice question is review, drawn uniformly from the game's other open stages: earlier passed stages, slipped stages, and other stages still in practice. If no focus exists, every practice question is review. The same item is not shown twice in a row (best effort).
5. If nothing is open to practise (the game has only placement), the session is filled to full length with **warm-ups**. These are counters-stage questions on the skills being placed, round-robin, helped and unscored (`meta.kind: 'warmup'`, `meta.scored: false`).
6. The check questions are woven in. They alternate with the other questions from the very start, and the rng decides whether a check or another question comes first. No two check questions sit side by side as long as there are other questions left, which there always are: a session has at least 12 questions and a check at most 6. A check may run past the play break.
7. One play break goes after `⌊n / 2⌋` questions.

Every plan for every unlocked game has 12 to 15 questions. This is tested for both profiles through 60 sessions of play. The same state, clock and seed always give the same plan.

### Games

- `unlockedGames`: a game is open when any of its skills, in the profile's grade, has an offered stage or a pending placement. Make-ten mover has no kindergarten skills, so it never opens for kindergarten. Match maker opens with Bond builder (`k-compare-to-5` needs `k-see-to-5` at counters), and for a new grade 1 profile at once (its two kindergarten skills are placed).
- `suggestedGame`, in four steps (issues [#25](https://github.com/aubreyarcangel/funtimemath/issues/25), [#31](https://github.com/aubreyarcangel/funtimemath/issues/31) and [#147](https://github.com/aubreyarcangel/funtimemath/issues/147); measured under [Simulated children: the suggested game](#simulated-children-the-suggested-game)):
  1. the first open game, in game order, with a pending grade 1 placement;
  2. on every other session, new work's turn: when the count of finished sessions is odd, of the open games with **new work**, the one that has gone longest without a session. Ties go to game order. New work is a stage in practice that can be played now (a stage back in practice after a slip included); a game with only checks waiting has none. When no game has any, the next steps decide;
  3. otherwise the game with the most overdue due check (the earliest due day), counting only checks on offered stages. Ties go to game order, so a check in Make-ten mover that has waited longer comes before a newer one in Flash frame;
  4. otherwise, of the open games that still have a stage not mastered, the one that has gone longest without a session (`lastPlayedDay`; a game never played has waited longest). Ties go to game order. When every open game is finished, all of them take turns the same way, so there is always a suggestion while a game is open. So every game with work left gets a turn, and a finished game takes none from it.
     - "A stage not mastered" counts every stage of the grade's skills in that game, locked ones included, so a game waiting on another game's skill keeps its turn for review and its checks. Counting only open stages was measured too (17 and 19 skills): every number in the tables below was the same.
- It only chooses which tile the hub highlights. The child can pick any open game on the hub, whatever is highlighted.
- `playable` is the games the caller can show; every step chooses only among them. The hub passes its built games ([hub.ts](../src/app/hub.ts)), so a game open but still being built, which is never played and so would always have waited longest, cannot pin the highlight to a tile the child cannot see. The engine knows nothing of which games are built: the app tells it.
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

The summary is `{ gradeComplete, skills, bringBack }`, with the skills above in `skills`. `gradeComplete` is true when every skill of the profile's grade is solid (every stage mastered) or marked known, and at least one is solid. ADR 0001 asks for it: promotion is an adult action, and this reports when the grade is done. The grown-up progress screen shows it as a banner ([app.md](app/49-the-grown-up-menu-progress-screen-and-grade.md), Interpretation 49).

- It uses the same skills as the ratings: the kindergarten skills for a kindergarten profile, and every skill, placed kindergarten skills included, for a grade 1 profile. Grade 1 records kept on a profile set back to kindergarten are ignored (Interpretation 15). Each skill's stages are its own, so `fast` counts only where the speed stage applies.
- It reuses the mastery rules: a stage counts once its three delayed checks have passed. One stage still in practice or awaiting checks makes it false. So does a **slip**, because a failed check sends the stage back to practice (on a placed skill's check track, all four support stages restart at counters). A stage mastered again after a slip counts; the slip count is history.
- A new profile is not complete.
- It is worked out each time the summary is computed. Nothing is saved, and planning and unlocking do not read it.

### Grade change

`gradeChangeSummary(state, to, playable)` says what `setGrade(state, to)` would do, for the **adult view**'s grade setting (issue [#75](https://github.com/aubreyarcangel/funtimemath/issues/75)). It gives facts, never words; the app words them ([app.md](app/49-the-grown-up-menu-progress-screen-and-grade.md), Interpretation 49). Every fact is worked out from the state and from `setGrade` itself, so it is true of the change. `playable` is the games the caller can show, as for `suggestedGame`: no other game is said to join, leave or wait.

- Both ways: `gamesJoining` and `gamesLeaving` (in game order), `placementsWaiting` (the kindergarten skills whose placement is pending after the change, in skill order), `everyPlacementWaiting` (that is every kindergarten skill) and `placementsPartlyAnswered` (one of them already has an answer, so it asks fewer than `DEFAULTS.placementLength` questions).
- Up to grade 1 (`to: '1'`): `gamesWaiting` (playable games with a grade 1 skill that stay closed, in `playable` order), `markedKnown` (the kindergarten skills the change marks known), `everySkillMarked` (that is all of them), `kindergartenTried` (some kindergarten skill is neither marked nor waiting, so it carries on as it is), `gradeOneSkills` (how many grade 1 skills there are), `gradeOneComesBack` (the profile already holds grade 1 records, which come back as they were left) and `gradeOneOpen` (grade 1 skills with an open stage after the change).
- Back to kindergarten (`to: 'K'`): `marksLifted` (the kindergarten skills whose mark the change lifts) and `gradeOneChecksWaiting` (some grade 1 stage is awaiting its delayed checks; they wait until the profile moves up again).

`masteryAwardedSkills(state)` lists every skill whose mastery creature the model has awarded, in either grade, in record order. The app restores a creature a failed collection save lost from it (mastery is awarded at most once per skill). Neither function saves anything.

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
  - **The day each game was last played**: kept for each known game with a whole day from 0 (1970-01-01) to `LAST_DAY` (9999-12-31); anything else (negative, past that, fractional, not a number, an unknown game) is dropped, so that game loads as never played. Load cannot know today, so a kept day later than today loads as stored and is written back as today when the profile opens (`settleClock`, called by the app's store on opening a profile), as every other stored day is (see Clock safety). A save from before issue #31 has none, so every game loads as never played and nothing else changes (tested on a save the app wrote before the change, [fixtures/save-before-31.json](../src/engine/fixtures/save-before-31.json)). The version stays 1: like every field here, it is normalised on load, so no migration step is needed. An older app reading a newer save drops the field, as it drops any unknown field.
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

All tables below were measured on 2026-11-12 with the **19 skills** on `main` then (three games). The days grow as skills are added: with 16 skills the always-right child finished on day 133, with 17 on day 145.

### Grade 1, placement answered like any question

A new grade 1 child, until grade complete or day 600 (the always-right child up to day 400).

| Rule | Always right: grade complete on day | 85%: grade complete by day 600 | 85%: mean day, of those | 85%: Make-ten mover share of sessions | 85%: days late, all games | Always right: days late, all games |
| --- | --- | --- | --- | --- | --- | --- |
| Before #25: placement or a due check first, in game order; then least-advanced skill | 151 | 2 of 40 | 413.5 | 24% | 12558 / 1 / 4 / 115 | 147 / 6 / 12 / 14 |
| Placement, then most unfinished stages | 151 | 39 of 40 | 398.8 | 39% | 12906 / 2 / 19 / 213 | 147 / 12 / 44 / 95 |
| Placement, then most unfinished stages, a due check breaks ties | 151 | 40 of 40 | 401.4 | 40% | 13455 / 2 / 17 / 212 | 147 / 12 / 44 / 95 |
| Placement, then the next check due soonest, then most unfinished | 151 | 40 of 40 | 411.4 | 40% | 13686 / 1 / 6 / 13 | 147 / 8 / 12 / 14 |
| Placement, then a check 3 or more days overdue, then most unfinished | 152 | 39 of 40 | 406.4 | 40% | 13509 / 3 / 7 / 13 | 147 / 9 / 13 / 14 |
| #25: placement, then the most overdue check, then most unfinished | 151 | 40 of 40 | 402.6 | 40% | 13549 / 1 / 6 / 13 | 147 / 8 / 12 / 14 |
| **The rule now (#31):** placement, then the most overdue check, then the game with work left longest without a session | 151 | 40 of 40 | 398.4 | 40% | 13595 / 1 / 6 / 13 | 147 / 8 / 12 / 14 |

Days late per game (n / median / p90 / max):

| Rule | 85%: Flash frame | 85%: Bond builder | 85%: Make-ten mover | Always right: Flash frame | Always right: Bond builder | Always right: Make-ten mover |
| --- | --- | --- | --- | --- | --- | --- |
| Before #25 | 4150 / 2 / 5 / 10 | 3296 / 1 / 3 / 115 | 5112 / 1 / 4 / 21 | 33 / 6 / 9 / 9 | 30 / 4 / 6 / 7 | 84 / 8 / 12 / 14 |
| Most unfinished stages | 4251 / 3 / 24 / 124 | 3227 / 1 / 22 / 213 | 5428 / 2 / 15 / 62 | 33 / 12 / 62 / 95 | 30 / 13 / 58 / 70 | 84 / 12 / 17 / 29 |
| Most unfinished, a due check breaks ties | 4402 / 3 / 24 / 162 | 3392 / 1 / 19 / 212 | 5661 / 2 / 13 / 61 | 33 / 12 / 62 / 95 | 30 / 13 / 58 / 70 | 84 / 12 / 17 / 29 |
| Next check due soonest | 4335 / 2 / 7 / 12 | 3720 / 1 / 6 / 13 | 5631 / 1 / 4 / 8 | 33 / 10 / 13 / 14 | 30 / 9 / 13 / 14 | 84 / 7 / 10 / 12 |
| A check 3+ days overdue first | 4349 / 4 / 8 / 12 | 3418 / 3 / 7 / 13 | 5742 / 3 / 5 / 10 | 33 / 10 / 13 / 14 | 30 / 9 / 13 / 14 | 84 / 8 / 12 / 14 |
| #25 | 4327 / 2 / 7 / 12 | 3585 / 1 / 6 / 13 | 5637 / 2 / 4 / 8 | 33 / 10 / 13 / 14 | 30 / 9 / 13 / 14 | 84 / 7 / 10 / 12 |
| **The rule now (#31)** | 4346 / 2 / 7 / 12 | 3600 / 1 / 6 / 13 | 5649 / 1 / 4 / 9 | 33 / 10 / 13 / 14 | 30 / 9 / 13 / 14 | 84 / 7 / 10 / 12 |

- Under the rule before #25, a day with any check due in Flash frame or Bond builder went to that game, as they come first in game order, so Make-ten mover was suggested only on days neither had one. Only 2 of the 40 children finished by day 600.
- Most unfinished stages alone left checks late (for the always-right child a median of 12 days and up to 95), and one 85% child unfinished.
- The rule of #25 finished all 40 and kept checks about as late as before #25. Next check due soonest is as good on lateness but reads future due days; a 3-day threshold adds a number to the rule for no clear gain.
- **The rule now** finishes the always-right child on the same day as both earlier rules (151), the 85% children 4 days sooner on average than #25 (398.4 against 402.6), and no check later than under #25. Its first version (#31 as first built: turns among every open game, finished ones included) cost the always-right child 3 days (154) and the 85% children 20 on average (422.1), because a finished game took its turn; turns among games with work left removed that cost.

### Every open game gets a turn: kindergarten, and grade 1 failing every placement

The children issue #31 was about. Kindergarten: a new kindergarten profile for 200 days. Grade 1 failing every placement: a new grade 1 profile that answers every placement question wrong, then practises like any child, for 90 days. "Longest wait" is the longest run of days on which Bond builder was open, still had a stage not mastered, and another game was suggested. The 85% columns are over the 40 seeds.

| Rule | Kindergarten, always right: Bond builder opens on day / first suggested on day / longest wait | Kindergarten 85%: worst days from opening to first suggested; worst longest wait | Grade 1 failing every placement, always right: Bond builder sessions in 90 days | Grade 1 failing every placement, 85%: fewest / mean Bond builder sessions in 90 days |
| --- | --- | --- | --- | --- |
| Before #25 | 2 / 78 / 76 | 117; 118 | 2 | 2 / 21.3 |
| Most unfinished stages | 2 / 37 / 35 | 88; 88 | 20 | 10 / 22.6 |
| Most unfinished, a due check breaks ties | 2 / 37 / 35 | 88; 88 | 20 | 10 / 22.8 |
| Next check due soonest | 2 / 78 / 76 | 152; 152 | 2 | 2 / 9.6 |
| A check 3+ days overdue first | 2 / 77 / 75 | 115; 115 | 2 | 2 / 16.0 |
| #25 | 2 / 78 / 76 | 128; 128 | 2 | 2 / 10.2 |
| **The rule now (#31)** | 2 / 3 / 9 | 1; 115 | 43 | 9 / 38.9 |

- Under #25 a new kindergarten child's Flash frame (25 stages with the skills of #13) always had more unfinished stages than Bond builder (17), so Bond builder, open from day 2, was first suggested on day 78. Now it is suggested the day after it opens, and waits at most 9 days. Issue #31 also asked for this without the skills of #13: that was measured with 17 skills before #13 merged (Bond builder opened on day 2, first suggested on day 3, longest wait 8; under #25, day 54) and cannot be re-run on `main` now, so it is not re-tested; the normal suite tests the 3-day bound on whatever skills `main` has.
- A grade 1 child who fails every placement had Bond builder in 2 of 90 sessions under #25; now 43.
- Step 2 (the most overdue check, step 3 since #147) still comes first: a child right 85% of the time often has a Flash frame check due every day, so Bond builder can still wait (115 days at worst for a kindergarten child; 9 sessions in 90 at worst for a grade 1 child failing every placement). See Known limits.

### With a fourth game (Match maker, issue #14)

Measured on `feat/14-comparing` (Match maker, three skills, counters only, every pair asked with "more" and with "fewer"), 22 skills, 2026-11-12. The earlier scratch-merge figures are in brackets where they differ:

| Rule | Always right: grade complete on day | 85%: complete by day 600; mean day | 85%: days late, all games | Always right: days late, all games | Kindergarten always right: opens / first suggested / longest wait | Grade 1 failing every placement, always right: Bond builder sessions in 90 days |
| --- | --- | --- | --- | --- | --- | --- |
| Before #25 | 161 | 1 of 40; 308.0 | 13399 / 1 / 4 / 79 [13231] | 156 / 6 / 11 / 13 | 2 / 78 / 76 | 2 |
| #25 | 161 | 40 of 40; 421.8 [423.6] | 14023 / 1 / 7 / 15 [14081] | 156 / 9 / 16 / 18 | 2 / 78 / 76 | 2 |
| **The rule now (#31)** | 161 | 40 of 40; 414.4 [414.1] | 14097 / 1 / 7 / 15 [14041] | 156 / 9 / 16 / 18 | 2 / 3 / 9 | 36 |

The normal suite's comparisons all pass with the fourth game: the rule now finishes the always-right child on the same day as the earlier rules, and no check is later than under #25's latest (the bound of 2 days is not used).

### New work gets every other session (issue #147)

Measured on 2026-12-27 with eight games and 39 skills. "The rule of #31" is the rule before this change. Days late is n / median / 90th percentile / max.

| Rule | Always right: grade complete on day | 85%: complete by day 600; mean day | 85%: days late, all games | Always right: days late, all games | Kindergarten always right: Bond builder opens / first suggested / longest wait | Kindergarten 85%: worst longest wait | Grade 1 failing every placement, always right: Bond builder sessions in 90 days |
| --- | --- | --- | --- | --- | --- | --- | --- |
| #31 | 263 | 12 of 40; 572.2 | 20042 / 2 / 12 / 23 | 249 / 12 / 25 / 27 | 2 / 3 / 9 | 135 | 38 |
| **The rule now (#147)** | 258 | 14 of 40; 559.9 | 19996 / 7 / 17 / 35 | 249 / 17 / 39 / 45 | 2 / 2 / 8 | 9 | 24 |

- Under #31 a check was due on most days, so new work waited: for the always-right grade 1 child Make-ten mover opened on day 19 and was first suggested on day 110. Now it is suggested on day 20. For four other grade 1 children (92% and 85%) it is suggested at most one day after it opens; under #31, 17 to 74 days after.
- Checks wait longer: at worst 45 days late for the always-right child (27 before) and 35 at 85% (23 before). The owner agreed to checks coming later ([ADR 0013](adr/0013-a-grown-up-sets-the-start-and-the-pace.md), point 7). The mastery rule is unchanged, and grade 1 is finished no later on average.
- The turn is read from `sessionsFinished`, which every save has, so nothing new is stored.

### What the normal suite asserts

The normal suite runs `suggestedGame` beside the rule before #25 and the rule of #25 (kept as policies in the simulation) on the same simulated children and compares them. It asserts no fixed days and names no game list, so it holds when a skill or a game is added (checked with a fourth game merged in):

- the always-right child (seed 1): grade complete at most 2 days (`FINISH_SLACK`) later than under either earlier rule, and no check more than twice as late (`LATE_TIMES`) as the latest under the rule of #31;
- three 85% children (seeds 7919 × 1 to 3), each run for at most four times the always-right child's days: each reaches grade complete, where the rule before #25 leaves at least one unfinished; Make-ten mover gets a larger share of sessions than under the rule before #25; and no check is more than twice as late as the latest under the rule of #31;
- lateness is not compared with the rule before #25. Each game adds checks and a session asks one, so lateness grows with the number of games under any rule: with a fourth game, #25 is itself 5 days past the rule before #25 for the always-right child (18 against 13). And the rule before #25 leaves the 85% children unfinished, so they never meet the later checks;
- a new kindergarten profile (always right, and 85% for three seeds) is suggested Bond builder within 3 days of it opening;
- a grade 1 child who fails every placement, then answers everything right, gets Bond builder at least 20 sessions in its first 90 days;
- while anything is in practice, no two suggested sessions in a row lack it, and a game with new work is suggested within twice as many sessions as there are games, for both profiles (every other session is new work's turn). The bound was the number of games until 2026-12-27. With eight games the tested seed kept to it and other seeds waited up to 12; with Bridge builder, the ninth, the tested seed waits 12 too, and another 14.

The full tables take about a minute and are opt-in:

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
   - add across the next ten: a from 21 to 89, not a multiple of 10, b from 2 to 9, crossing the ten (ones of a + b ≥ 11);
   - subtract within 100: a from 21 to 99, not a multiple of 10, b from 2 to 9, more than a's ones (288 facts, fact kind `subtract-across`, Interpretation 43).
9. **"Within 100" means every number is at most 100.** The largest sum generated is 98. The design's example was 97 + 7 = 104, which is past the cap. The owner approved correcting it to 87 + 7 in docs/design.md.
10. **Not built yet:** "split either number" (the later, deeper make-ten stage) and equal-groups seeing. The design says equal groups is not tracked.
11. **A second miss is within one presentation.** It means the first try was wrong and the fix (with the model in view) was also wrong. The game signals it with `secondTryCorrect: false`. Drops do not apply to checks, placement or warm-ups.
12. **Placement uses counters-stage questions.** This respects the numerals-after-counters order rule. A placement set is 4 unhelped questions, passing at 3 (its own DEFAULTS).
13. **Which kindergarten skills are placed.** A new Sparkle places all of them. Since issue #150 a promoted child and a made profile place none: skills not started are marked known instead. Placement already waiting in a save stays. Placement sets are not limited by `maxChecksPerSession`.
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
23. **`suggestedGame`** prefers pending placement, then, on every other session, the game with a stage in practice that has gone longest without a session (issue #147), then the game with the most overdue check (issue #25), then, of the open games with a stage not mastered (all open games when none has), the one that has gone longest without a session (issue #31); ties go to game order. It only sets the hub's highlight: the child can pick any open game.
24. **When `skillMastered` fires.** It needs every stage mastered, and fires once per skill per profile.
25. **Adult summary** definitions are as above. A grade is complete when every skill the profile's grade shows is solid; for grade 1 that includes the placed kindergarten skills.
26. **`finishSession` always emits `sessionFinished`,** even for a session with no answers.
27. **Answers for a locked or not-offered stage are not scored.**
28. **Clock safety.** Future stored days are read as today when planning, and written back as today by `settleClock`, `recordAnswer` and `finishSession`. Reading them as today alone is not enough: the due day would move to tomorrow every day. The engine cannot write during `planSession` or `dueChecks`, which are pure queries, so the app should call `settleClock` when a profile opens.
29. **Load normalises rather than rejects** wherever a field can take its new-record default. A save is rejected when it has no usable version, profile, grade or skills, or when a stage record is malformed or has an unknown status. A missing stage record is filled in.
30. **Due checks on stages that are not offered wait.** `dueChecks` still lists them, so the adult view shows them, but `planSession` and `suggestedGame` ignore them until the stage is offered.
31. **Adding across a ten with counters asks two parts (owner decision).** Make-ten mover's counters stage is predict, then move: how many of the second number fill the ten, then the total (`[toTen, a + b]`). It mirrors a "see" item with its picture. The engine still takes one `firstTryCorrect` per item; the app counts it right only if both parts were right first try ([app.md](app/01-multi-part-questions.md), Interpretation 1).

32. **Subtracting across 10 is three skills, one method each (fidelity round 1, rules R76 to R83).** Take to ten ("the make 10 strategy") keeps the id `g1-subtract-across-10` and its progress; take from ten (`g1-subtract-from-ten`) and the missing part (`g1-subtract-missing-part`) follow in that order. "Secure" is the engine's own signal: the next method opens once every support stage of the one before has passed the accuracy gate (`prerequisiteStage: 'missing'`), so a child takes one method through counters, blank, numerals and missing before meeting the next. No new rule, no timing, no new count. The order after the first is inferred in the rule book and is **judgement**.
33. **Two parts to the total before a missing part (fidelity round 1, rules R103 to R105).** `k-join-to-5` and `k-join-to-10` ask the total of two parts; each split skill of the same range opens once its join passes counters (the usual rule). A grade 1 profile places them like every kindergarten skill, so a new grade 1 child has four Bond builder placement sets (16 questions): a session holds 12 to 15, and the rest continue next session.
34. **A double is never the first bond (rules R68, R137).** In every plan, the first question of a stage the child has never answered is not a double (equal parts), whatever its kind: grade 1 placement, warm-up padding, a delayed check or practice. "Never answered" means no scored answer and no delayed check on that stage, no placement answer if it is the skill's first stage, and no question of that stage earlier in the same plan. Such a question is redrawn until it is not a double (and not the item just before it), when the skill has any other fact (after 50 draws that are all doubles, which only a broken random source gives, the skill's first fact that is neither is taken, so planning always ends); so a new grade 1 child's first Bond builder question is never 1 + 1. The one exception is an item brought back one stage lower after two misses: the child has met that very item already. Only the first question of such a stage; later questions are drawn as before. What this does not do: it does not order bonds from easy to odd (R68's "expanded form first" beyond doubles is not built). Tested by a seeded simulation through the planner and `recordAnswer` over new kindergarten and grade 1 children and saves from before the joins, a month of every game each ([joins.test.ts](../src/engine/joins.test.ts)).
35. **Saves from before round 1.** They load without quarantine: the new skills are filled in by `ensureSkills` and opened at once if their prerequisites are already met (a kindergarten child past `k-see-to-5` counters gets `k-join-to-5`; a child already secure in take to ten gets take from ten); skills already open stay open; a grade 1 save places joins it never answered. A dropped item of take from ten or missing part stored under `g1-subtract-across-10` is no longer one of its facts and is dropped, as any invalid drop is. Tested in [methods.test.ts](../src/engine/methods.test.ts) and [joins.test.ts](../src/engine/joins.test.ts).
36. **A try-out's skill model** ([tryout.ts](../src/engine/tryout.ts)). Built from nothing but the profile id, so the child's real state is not an input. It is the skill's own grade (a kindergarten skill at grade K, so no grade 1 placement comes in; a grade 1 skill at grade 1, even for Rex). Every ancestor's stages, and the chosen skill's stages before the chosen one, are `mastered` (dated today, `masteryAwarded` true for ancestors), so no check is due; the chosen stage is `practice`; every other skill is locked with no placement. The ordinary planner then plans a normal practice session whose focus is the chosen stage, with every third question review from the game's other open stages (the mastered ones). `planSession`, the unlock rules and `recordAnswer` are unchanged; answers in a try-out score as usual on the throwaway. Tested for every skill and stage in both profiles in [tryout.test.ts](../src/engine/tryout.test.ts).
37. **Adding across 10 the other way is its own skill (issue #10, rules R72; owner decisions 2026-11-11).** `g1-add-across-10-other-way` breaks the first number to fill the second's ten (9 + 6: 9 as 4 and 5). Its facts are `add` facts with `split: 'first'` (a and b from 2 to 9 across 10, not a double, the part moved 10 − b at most 5, `OTHER_WAY_MOST_MOVED`: 26; owner decision 2026-11-11), keyed `add:9+6:split-first`, so they are never the first way's (`add:9+6`, unchanged). Its expected answers: counters `[10 − b, a + b]`, blank and numerals `[a + b]`, missing `[a]` (the number broken, ☐ + 6 = 15). It opens with `prerequisiteStage: 'missing'` on `g1-add-across-10`. It was the last skill in `SKILLS` (owner decision, 2026-11-11), and since issue #18 is followed only by five and five, which needs it (Interpretation 42), so `focusStage`, which picks the furthest-listed skill with a stage in practice, makes it the session's focus once it opens; the review slots may ask the first way (one way per question, owner decision). While any stage of it is in practice, the other Make-ten mover skills still in practice (subtracting, the next ten) lose the focus slots: they are asked only in the review slots (every third question, shared with every other open stage of the game) until the other way's stages are through their gates. That is an accepted consequence of the owner's order decision (2026-11-11). What else reads the list's order: the try-out list and the adult summary (it is listed last but one), `dueChecks` (the order due checks are offered), `refreshUnlocks` and `ensureSkills` (order-free: a prerequisite is read from the gate record), and the key order of a new child's saved skill records, which `restoreMastery` walks when it gives back creatures missing from a collection. A mastery creature is chosen by how many the child has already earned, never by a skill's place in the list, so moving a skill changes no creature an existing skill earns (tested in [collection.test.ts](../src/rewards/collection.test.ts)). A save holding a fact no longer asked (none exists: the six were never shipped) lets that dropped item go on load. Saves from before it load: `ensureSkills` adds its record, locked, or open at counters for a child already secure in the first way; nothing else changes. If the first way slips after the other way has opened (a failed delayed check on any of its stages), the other way stays open with its progress, as each later subtracting method does when the one before slips; only the stage that slipped goes back to practice. **A grade complete before it is not complete after it**: the new skill is untouched, so `adultSummary().gradeComplete` turns false for a grade 1 child who had every skill solid, until it is mastered (every earned reward stays). Tested in [other-way.test.ts](../src/engine/other-way.test.ts).
38. **Kindergarten quantities to 100** (issue #13; owner decisions 2026-11-11: two skills after the teens, 21 to 50 then 51 to 100, flashed down to a floor of 1 second). `k-see-21-to-50` needs `k-teens` and `k-see-51-to-100` needs `k-see-21-to-50`, each met at counters (the usual rule). No speed stage (kindergarten speed is within 5 only). Their frame is `frames-to-100`; their flash steps 3 s, 2 s, 1.5 s, 1 s by the usual rule and stops there (`shortestFlashMs: 1000`; the 3 s start is judgement). Never a multiple of ten is judgement (a quantity is tens and 1 to 9 ones, as a teen is 10 and 1 to 9). What two more kindergarten skills do (tested in [quantities.test.ts](../src/engine/quantities.test.ts)):
    - **Grade 1 placement**: a new grade 1 child places ten kindergarten skills, six of them in Flash frame (24 placement questions there, over two sessions); the two new ones come last. A grade 1 save whose placement was all done finds both new skills pending, so Flash frame opens with their placement sets (`suggestedGame` puts a pending placement first).
    - **Grade complete**: a kindergarten or grade 1 profile complete before is not complete after, until the two new skills are mastered (a grade 1 child must place them first). With them mastered, each grade is complete again.
    - **Saves from before** load without quarantine; the two skills are filled in locked, and a kindergarten child already past the teens finds 21 to 50 open.
39. **A failed placement keeps the teaching order** (owner-accepted decision, 2026-11-11: the owner has delegated such decisions to the orchestrator's recommendations and is told of each; found in review of issue #13). Placement used to open a failed skill at counters whatever its prerequisites, so a grade 1 child who failed a chain (6 to 10 and 1 to 5, or 21 to 50 and 51 to 100) had every skill of it open at once, and the session's focus (the furthest open skill) went to the last of them first: with grade 1 work done, 51 to 99 before 21 to 49. Now a failed placement opens nothing itself: the skill stays locked with its placement `failed`, and `refreshUnlocks` opens its counters stage as it does for any skill, at once if its prerequisites are met (`prerequisiteMet`, at the skill's own `prerequisiteStage`), otherwise once they are. It applies to every placed kindergarten skill (the existing chains included: 6 to 10 waits for 1 to 5, more to 10 for 6 to 10, the teens for more to 10, the joins and splits for theirs). A passed placement is unchanged: it shows the skill, so it is placed whatever its prerequisites. The rule acts only at the moment a placement fails, including a full set still pending in a save, which is settled on load (that skill was locked anyway). Nothing re-locks: a save in which failed skills are already open loads with them open, unchanged (tested in [placement-order.test.ts](../src/engine/placement-order.test.ts)). What it does to a grade 1 child who fails every placement (measured in review, and the start tested in [hub.test.ts](../src/app/hub.test.ts)): the start is the same as a new kindergarten child's, Flash frame only, practising `k-see-to-5` counters. Before that, while Bond builder still has placement pending, its placement session (day 4 in the review's run) is 3 placement questions and 11 unscored warm-ups. Once its placements have failed, Bond builder leaves the hub until `k-join-to-5` opens, which happens when `k-see-to-5` passes counters.
40. **"Played" means a finished session (issue #31).** `lastPlayedDay` is written only by `finishSession`, beside `sessionsFinished` and `lastSessionDay`: it is the one place the engine records a session and its game, and a session the child leaves part-way is not a turn. Answers alone do not count. A try-out writes nothing (Interpretation 36). Tested in [last-played.test.ts](../src/engine/last-played.test.ts).


41. **Comparing (Match maker, issue #14).** Three skills, `k-compare-to-5` (frame `five-frame`), `k-compare-to-10` (`ten-frame`) and `g1-compare-to-20` (`two-ten-frames`); the game draws each number as one strip of 5, 10 or 20 boxes (the owner's choice, 2026-11-12), the skill's frame giving the strip's length; [teaching page](teaching/match-maker.md).
    - **`onlyStages`**: the `skill()` helper takes the stages a skill's teaching supports; the comparing skills are counters only, because his material gives no form for comparing without the picture. It is never used to drop a stage a skill's teaching has.
    - **`placementTrackStage(def)`** replaces the constant: a placed skill's delayed checks run on `missing`, or, for a skill without it, on its last support stage (comparing: counters). Three passed checks master it; a failed one restarts it at counters, as for every placed skill. Persistence and `settlePlacement` use it.
    - **Facts**: every ordered pair, so the larger is on top as often as on the bottom, both at least 1, at most `COMPARE_MOST_APART` (5) apart (judgement, so the extras are seen at a glance, R64); the larger from 1 to 5, 6 to 10 or 11 to 20, so each skill is its own range. Every pair, same pairs too, is listed with `ask: 'more'` and with `ask: 'fewer'`, so half the questions ask which has fewer (R15, R90; owner-delegated decision 2026-11-12), and the word never tells whether the two are the same. The "more" item key is the one it had before "fewer" was asked (`compare:4,7`); "fewer" adds `:fewer`.
    - **Same-pair weighting**: each same pair is listed often enough that about one question in five is a same pair (judgement): his first question is "are they the same?", so the same key must be a real answer. The planner draws facts evenly, so the rate holds through it (tested: 12% to 30% over 60 plans; "fewer" 35% to 65%).
    - **Prerequisites** (judgement; his material places comparing only in "K and one", R97): within 5 after `k-see-to-5` counters; within 10 after within 5 and `k-see-6-to-10`; within 20 after within 10 and `g1-see-to-20`, and listed right after it. Within 5 before within 10 is R92.
    - **What three more skills do** (tested in [compare.test.ts](../src/engine/compare.test.ts)): grade complete needs them; a grade 1 child places the two kindergarten ones (a failed placement opens nothing until its prerequisites are met, Interpretation 39); old saves load with them locked, or open where their prerequisites are met; Match maker's placement is suggested after Flash frame's and Bond builder's, in game order.
42. **Adding across 10 with five and five is its own skill (issue #18, rules R73; owner decision 2026-11-11 on the work).** `g1-add-across-10-five-and-five` moves nothing: the ten is the two fives (9 + 6: 9 as 5 and 4, 6 as 5 and 1). Its facts are `add` facts with `split: 'fives'`, a and b from 6 to 9, both orders, doubles included (16), keyed `add:9+6:fives`, so never another way's. Why 6 to 9 (judgement, the teaching page has the reasons): each number needs a full top row and something in its bottom row; with a 5 the way is the first way's move. Its expected answers: counters `[(a − 5) + (b − 5), a + b]` (how many in the bottom rows, then the total), blank and numerals `[a + b]`, missing `[b]` (a + ☐ = sum). No part fills a ten. It opens with `prerequisiteStage: 'missing'` on `g1-add-across-10-other-way`, so only once the other way is secure. It is the last skill in `SKILLS` (owner decision, 2026-11-12), so `focusStage` makes it the session's focus once it opens, and the other way and the rest of the game are asked in the review slots until its stages are through their gates. Each question is one way, but a session can hold all three adding ways (review slots and delayed checks); whether it should hold one only is open, for the owner. The planner is unchanged. The same consequences as Interpretation 37's, for a skill added last: a creature is chosen by how many have been earned, never by the skill's place in the list; saves from before load, the skill filled in locked, or open at counters for a child already secure in the other way; a grade complete before is not complete after, until it is mastered; a slip of the other way after it has opened leaves it open with its progress. Tested in [five-and-five.test.ts](../src/engine/five-and-five.test.ts).
43. **Subtracting within 100** (issue #12; rules R77, R81, R100, R113; owner decisions on the issue: grade 1, starts 21 to 99, take 2 to 9, take to ten only, at most 100; the [ADR 0001](adr/0001-grade-caps-and-depth-stages.md) amendment of 2026-11-12). `g1-subtract-within-100` is its own skill with its own fact kind, `subtract-across` (`{ a, b }`, key `subtract-across:25-6`), so no item key is shared with subtracting within 20. Its facts: a from 21 to 99, not a multiple of ten (judgement: no ones to take first), b from 2 to 9 and more than a's ones, so every take crosses a ten; no start ending in 9 qualifies, so the largest is 98, and there are 288. `expected` is `[a − b]`, or `[b]` at the missing stage. Frame `tens-and-ones`, no speed stage. It needs `g1-subtract-across-10` and `g1-next-ten`, each met at counters (the usual rule). It sits after `g1-add-across-next-ten` and before `g1-add-across-10-other-way` and `g1-add-across-10-five-and-five` (owner decision, 2026-11-12), so those two stay the last of the list and each is the focus once open (Interpretations 37 and 42); while both are locked, this skill is the focus once it opens. What a new grade 1 skill does (tested in [subtract-within-100.test.ts](../src/engine/subtract-within-100.test.ts)): saves from before load without quarantine, its record filled in locked, or open at counters for a child already past both prerequisites; a kindergarten profile never sees it; a grade 1 child complete before it is not complete after it, until it is mastered.

44. **Shifting a ten (Make-ten mover, issue #11 part A).** `g1-shift-a-ten`, grade 1, frame `tens-and-ones`, the four support stages, no speed stage; [teaching page](teaching/make-ten-mover.md#shifting-a-ten-issue-11-part-a).
    - **Facts** (`kind: 'shift-ten'`, key `shift-ten:43`): 21 to 49, never a multiple of ten (27). `expected` was `[ones, ones + 10]` at every stage, the two steps (43: `[3, 13]`); since issue #49 it is the ones, then both parts of the bond after the shift (`[3, 30, 13]`), Interpretation 45.
    - **Prerequisites**: `g1-next-ten` and `k-see-21-to-50`, each met at counters (the default), as the next ten and adding across it open: a new skill, not a later way of the same sum (those name `missing`). For a grade 1 child `k-see-21-to-50` is met by placement.
    - **Order**: listed right after `g1-add-across-next-ten` and before `g1-subtract-within-100`, `g1-add-across-10-other-way` and `g1-add-across-10-five-and-five`, so the focus rule needed no change and subtracting within 100 is still the focus once it opens (issue #12), with the other two ways the last two. The planner focuses the furthest-listed skill with a stage in practice, so shifting is the focus while no later-listed skill is in practice. Who meets it as the focus (measured in review by simulation, 2026-11-12): a new child, for whom it opens 13 to 25 days before subtracting within 100, and a child who has finished everything else, both get it as the focus and master it in roughly 13 to 28 Make-ten mover sessions. A child with a later-listed skill already in practice (subtracting within 100, the other way or five and five) gets it only as review, about one question a session or fewer, until that skill is done (an open decision for the owner, below). Once every gate is passed there is no focus: every practice question is review drawn from all the game's open stages, and its delayed checks are asked as they fall due.
    - **Grade cap**: grade 1 widens to shifting within 50, for this skill only (the [ADR 0001 amendment for shifting a ten](adr/0001-grade-caps-and-depth-stages.md#amendment-2026-11-12-shifting-a-ten-within-50-issue-11-part-a), 2026-11-12; [design.md §2](design.md#grade-caps)); tested with every fact at every stage and 300 seeds per stage.
    - **What one more skill does**: 25 skills; grade complete needs it; old saves load with it locked, or open where its prerequisites are met; it earns a mastery creature like every skill (repeats, [app.md](app.md), Rules, "Rewards").
45. **Shifting a ten: both parts of the bond after the shift (issue #49; the owner's decision of 2026-11-12).** `expected` is three parts at every stage: the first bond's ones, then the shifted bond's tens and ones (43: `[3, 30, 13]`). They come from `shiftParts(n)` ([items.ts](../src/engine/items.ts)), each with its step (0 before the shift, 1 after) and its place in the bond (`tens` or `ones`); the game and every shift test read it too, for pads, prompts, the move between the steps and the answers given, so the parts are named in one place.
    - **Three parts, not four (owner decision, 2026-11-12); the four-part form a recorded alternative behind one switch**: `SHIFT_FIRST_STEP_BOTH_PARTS` (false) asks the first step's ones only; true asks its tens as well, four parts (`[40, 3, 30, 13]`), following his first example. The owner chose three because a question counts right first time only if every part is, so for a child right 95% of the time on each part, the chance of passing the 9-of-10 gate within 10 questions is 75.5% with the old two parts, 57.2% with three and 41.6% with four (measured in review with the real engine, 2026-11-12), and because he states the first bond himself in his second example and skips it in the harder version. Flipping it changes nothing else: the shift tests derive the parts from `shiftParts` and pass with it either way (each setting has one test that pins its parts and is skipped under the other).
    - **Scoring**: unchanged. The runner already gives each part its own first try and fix; the question is right first time only if every part is (tested with each part missed once).
    - **Saved progress carries over** (tested in [shift.test.ts](../src/engine/shift.test.ts) against a save written by the two-answer form, with a passed counters gate, a part-filled blank window and two item drops): the fact keys are unchanged (`shift-ten:43`), and nothing saved holds an expected answer (a stage record is its window of first tries, its gate, checks and slips; an item drop is the skill, the item key, the fact and its stages). So the save loads and saves again byte for byte, every window, gate and check stands, and a dropped item comes back asked in the new form. Mastery records carry over as they are: a first try counted under the two-answer form stays in the window and counts toward the gate and checks as before; no record is reset. A question asks more now, so a window filled under the old form was filled on an easier question; that is accepted (judgement), as the change is a teaching correction, not a new skill.
46. **Matching two parts to a bond or an equation (Many ways, issue #122).** Three kindergarten skills, each counters only (`onlyStages`, as the comparing skills: his matching pages always have a picture on one side): `k-forms-to-5` (frame `five-frame`), `k-forms-to-10` (`ten-frame`) and `k-forms-teens` (`two-ten-frames`); [teaching page](teaching/many-ways.md), [the game's screen](app/67-many-ways.md).
    - **Facts** (`forms`, key `forms:3+6:bond:7+2|3+6|3+5`, the cards in place order): within 5, every pair of parts with a total of 2 to 5 on bond cards, in all six orders of the three cards (60); within 10, every pair with a total of 6 to 10 on bond cards and on equation cards, one order each, going round the six in list order (70; every order would be 420); the teens, a ten and 1 to 9 ones on bond cards and a ten and 2 to 9 ones with the ones blank, in all six orders (102). So each place holds the right card about a third of the time.
    - **The other two cards** (judgement, after his traps; the teaching page has the rule): within 10, one with the same total and different parts and one sharing the first part, or else one sharing the second part; for a teen, the digits read as its parts (10 and 4: 1 and 4) and the ones a counter out. No card is another again or another's parts the other way round, so exactly one card matches. 11 is not asked with the ones blank: its digits card would be 1 and 10, the right parts the other way round.
    - **`expected`**: `[place, blank]` (above). The first part is a choice, a card tapped, as Match maker's first part is a row tapped: the answer sweep counts neither as a number said.
    - **Prerequisites** (judgement, from his order): within 5 after `k-join-to-5` passes counters; within 10 after within 5 and `k-join-to-10`; the teens after within 10 and `k-teens`. A grade 1 child meets them as placement, like every kindergarten skill; there is no grade 1 skill of its own (teaching page, open decision 1).
    - **Tested** in [forms.test.ts](../src/engine/forms.test.ts) (the facts, the cards, the places through the planner, the grade cap) and through the game in [src/games/many-ways/](../src/games/many-ways/).
47. **A statement on a scale (Steady scale, issue #122).** Three skills, each with the counters, numerals and missing stages (`onlyStages`; no blank stage and no speed stage, the teaching page has why): `k-balance-to-5` (frame `five-frame`), `k-balance-to-10` (`ten-frame`) and `g1-balance-to-20` (`two-ten-frames`); [teaching page](teaching/steady-scale.md), [the game's screen](app/66-steady-scale.md).
    - **Facts** (`balance`, key `balance:3+2=4+1@2` for a true statement, `balance:3+2=4+1@2:5` for the false one written with 5 at the marked place): 76, 123 and 120, about half true. Which statements, the false number (one more or one less, or the trap straight after the equal sign) and the few true statements with no false partner are the teaching page's rules ("The statements"), built in `balanceFacts` ([items.ts](../src/engine/items.ts)).
    - **`expected`** (above): the verdict is a choice, a key tapped, as Match maker's row is: the answer sweep counts it as no number said. Every fact is asked at every stage: the missing stage asks the true statement's marked number, so a false fact and its true partner ask the same missing number there (two item keys, one question).
    - **Prerequisites** (judgement, from his order: frame, bond, equation, then the scale): within 5 once `k-join-to-5` has passed every support stage, its equation stage included (`prerequisiteStage: 'missing'`); within 10 after within 5 and `k-join-to-10` the same way; within 20 after within 10 and `g1-add-across-10`, through counters. A grade 1 child meets the two kindergarten skills as placement, like every kindergarten skill, and its placement checks run on `missing`, the last support stage (`placementTrackStage`).
    - **Order**: `g1-balance-to-20` is listed after `g1-subtract-within-100` and before the two later adding ways, so those stay the last of the list and the focus once open (Interpretations 37 and 42).
    - **Tested** in [balance.test.ts](../src/engine/balance.test.ts) (the facts, the trap, the half true through the planner, the grade cap) and through the game in [src/games/steady-scale/](../src/games/steady-scale/).

48. **Story problems (Story boxes).** Five skills, each with the counters and numerals stages (`onlyStages`), no speed stage: `k-story-to-5`, `k-story-to-10`, `g1-story-to-20`, `g1-story-change` and `g1-story-start`. The fact is `{ kind: 'story', story, a, b, unknown }`: `come` (a, then b come), `leave` (a left once b have gone, so the start is a + b) or `together` (two groups, only the end asked).
    - **Answer parts**: four. The first three place the story's three numbers in the order it tells them (`storyNumbers`), each `STORY_BOX.part` (1) or `STORY_BOX.total` (2); the last is the number the story does not give.
    - **Facts**: totals 2 to 5, 6 to 10, and 11 to 18 with both parts under ten.
    - **The always-right child finishes a day later** than under the rules before #25 and of #25 (252 days against 251), where with six games it finished three days sooner (223 against 226). Nine other places in the skill list gave the same, so `suggestion.sim.test.ts` now allows one day (`FINISH_SLACK`).
    - **Tested** in [story.test.ts](../src/engine/story.test.ts) and through the game in [src/games/story-boxes/](../src/games/story-boxes/).

49. **Equal parts (Equal cuts).** Three skills, `k-cut-bars`, `k-cut-squares` and `g1-cut-circles`, each with the counters stage only and no speed stage. The fact is `{ kind: 'cut', shape, parts, size }`: 2, 3 or 4 parts of a bar, a square or a circle at three sizes, so nine facts a skill.
    - **Answer parts**: two. The first is what the child's cuts make, `CUT_RESULT` (1 equal, 2 unequal, 3 another number of parts): the game measures the cuts, the engine only names the right result. The second is the part's name, sent as how many make the shape (2, 3 or 4).
    - **No frame.** `SkillDef.frame` may be null for a skill whose picture is not a frame.
    - **Place in the list.** The kindergarten two after the story skills and before Many ways', which stay last in kindergarten; the grade 1 one after the story skills and before the other ways of adding across 10.
    - **The always-right child finishes two days later** than under the rules of #25 (263 days against 261), a day later than with seven games, so `suggestion.sim.test.ts` now allows two (`FINISH_SLACK`).
    - **Tested** in [cut.test.ts](../src/engine/cut.test.ts) and through the game in [src/games/equal-cuts/](../src/games/equal-cuts/).
50. **Grade 2's first nine skills.** Fact kinds `add-three`, `join-tens`, `take-tens`, `add-places` and `take-places`; `g2-forms-two-digit` and `g2-shift-a-ten-to-100` use the kinds grade 1 and kindergarten have. A two-digit question has a part for the tens, the ones and the total at the counters stage, and the total alone at the numerals stage. The facts of two two-digit numbers are a list with every tens pair and every ones pair in it, not every sum (there are thousands); three numbers' have every tens triple, and a spread of the ones. About two in three take aways need a ten shifted. `gradeComplete` stays false in grade 2, because these nine are part of the grade, not all of it ([summary.ts](../src/engine/summary.ts)).
    - **Simulated** ([grade-2.sim.test.ts](../src/engine/grade-2.sim.test.ts)): a new grade 2 child, one session a day of the highlighted game, three seeds each. No question is from an earlier grade. All nine skills are open by session 26 for a child always right, and by session 32 at 85% right. All nine reach Knows it by session 65 (always right), 69 (95%) and 90 to 119 (85%). After that a child has only checks and practice until more of grade 2 is built.
51. **Two ways to a total (Bridge builder).** Two skills, `k-bridge-to-10` and `g1-bridge-to-20`, with the counters and numerals stages and no speed stage. The fact is `{ kind: 'bridge', gap, most }`: a gap of 5 to 10 with exactly 2 planks, or of 11 to 20 with 2 or 3.
    - **Answer parts**: two, a bridge and then a different one. The game adds the child's planks and sends a `BRIDGE_RESULT` (1 fits, 2 short, 3 long, 4 the same planks as before, in any order); the engine only names `fits` as right both times.
    - **Place in the list.** The kindergarten one after Equal cuts' and before Many ways'; the grade 1 one after Equal cuts' and before the other ways of adding across 10.
    - **Tested** in [bridge.test.ts](../src/engine/bridge.test.ts) and through the game in [src/games/bridge-builder/](../src/games/bridge-builder/).

## Known limits

- **Checks are asked only in the game they belong to.** A due Bond builder check waits until Bond builder is played. `suggestedGame` mitigates this by suggesting the game with the most overdue check first.
- **Checks still come late when many fall due, and later with each game added.** A session asks at most one check (`maxChecksPerSession`), so checks queue. In the simulation with 19 skills and three games, a grade 1 child who answers everything right has half its checks 8 or more days past their due day and 14 at worst (under #25 and the rule now alike; 6 and 14 under the rule before #25); a child right 85% of the time has 1 day at the median and 13 at worst. Each game added brings its own checks, and a check is asked only in its own game, so lateness grows with the number of games under any rule: with the fourth game (Match maker, #14, 22 skills, measured on its branch) the always-right child's median is 9 and its worst 18, and the 85% children's worst is 15, under #25 and the rule now alike. Checks at +1, +3 and +7 days are the design; these are later than that. **Open owner decision**: whether to allow more than one check per session (`maxChecksPerSession`).
- **A due check still beats a game's turn.** Step 2 of `suggestedGame` comes before the turns of step 3, so a game whose checks are due day after day is suggested day after day. A kindergarten child right 85% of the time may wait up to 115 days for Bond builder (128 under #25), and a grade 1 child right 85% of the time who fails every placement may get as few as 9 Bond builder sessions in 90 days (2 under #25). The child can still pick Bond builder on the hub.
- **Part-finished checks restart at midnight.** Answers toward a check carry over only within the calendar day they were given.
- **One visible difference.** A speed-stage check flashes at 500 ms, which can differ from that stage's current practice duration.
- **Not decided or not built here:**
  - the hub's behaviour when everything under the cap is mastered (ADR 0001 leaves this open);
  - **transfer probes**, the adult gate and the grade-setting screens, which belong to the UI;
  - rewards, creatures and theme; the engine only emits events (they live in the app, see [app.md](app.md)).
