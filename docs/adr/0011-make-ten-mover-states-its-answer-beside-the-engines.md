# Make-ten mover states each answer beside the engine's

Status: accepted (issue #69, merged in #77; recorded in issue #79)

## Context

The engine works out a question's answer parts once: `expectedFor` in [items.ts](../../src/engine/items.ts) fills `q.expected`, and the runner marks a child's taps against it. Make-ten mover also says each answer aloud after a second miss ("It's 6."), so it must know the answer too.

An architecture review found two answer rules, engine and game, and proposed that only the engine compute the answer and the game read `q.expected`. That was built and dropped. With one statement of the answer, nothing catches a wrong engine rule. The reviewer planted one: five and five, 9 + 6, missing stage, keyed with the wrong part. The game, reading only `q.expected`, drew 9 + ☐ = 15 and marked a child's right answer wrong. `main`, with two statements, refused the question.

## Decision

The answer is stated twice, on purpose, and each side states it once:

- The engine names the answer once: `expectedFor` → `q.expected`.
- The game names the answer it says once: `answersSaid(q, f)` in [make-ten-mover/present.ts](../../src/games/make-ten-mover/present.ts). Every "It's X." line reads it. Which number a part asks is where the game puts its box, which is the game's own knowledge. Some parts are worked out by the picture's layout: the part that fills the ten (`toTen`), five and five's bottom rows (`left`) and the difference. The rest are worked out by the game itself: the boxes to the next ten (`more`, which `layoutTensAndOnes` only range-checks), each shifted bond (`shiftValues`), a sum, and the number asked at the missing stage, from the fact.
- `canPresent` refuses a question on which the two disagree, part by part or in count. It also refuses one not drawn as its stage says (`shownAs(q) !== q.stage`).

A question refused shows nothing; a question taught wrong marks a child's right answer wrong. A refusal is the better failure. What protects the child is that the game's statement is separate from the engine's rule, not where each of its parts is worked out.

[answers.test.ts](../../src/games/answers.test.ts) sweeps every skill, fact and stage of all four games against `q.expected`, so a planted wrong rule fails the suite, not only the child's session.

Bond builder is the same design: its `canPresent` recomputes its one answer part (the total of a join, the other part of a bond) and refuses a question whose `q.expected` differs. Make-ten mover's `BUILT` stays the game's own number ranges, because its pictures can draw more than each skill asks.

## Considered options

- **Only the engine computes the answer; the game reads `q.expected` and computes nothing.** Tried in #77 and rejected: it removes the only check on the engine's rule, as the planted case shows.
- **The game keeps a full copy of the engine's rule.** The state before #77 (`expectedFor` and `shapeOf` inside the game). Rejected: two different statements inside the game, and both sides reading the same function missed a wrong rule for shifting a ten.

## Consequences

- Do not re-propose a single answer rule for these games without new evidence that answers the planted-rule case: what catches a wrong engine rule before a child is marked wrong.
- A new answer part, or a change to which part a stage asks, is a change in two places (`expectedFor` and `answersSaid`, or Bond builder's `canPresent`), and the sweep fails until both agree.
- Architecture reviews: a candidate's evidence is confirmed by a second agent before it is called strong. The review's evidence for #69 was right about the duplication and wrong about what could be removed; a second agent checking what the duplication protects would have found the planted-rule case before the work was built.
