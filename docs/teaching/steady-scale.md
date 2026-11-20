# Steady scale

A written equation, a two-pan scale that stands for its equal sign, and each side's counters on a pan. The child says what each side is worth, then whether the statement is true or false, and the scale is let go to check. At the last stage the child finds the missing number that keeps the scale balanced. Code: `src/games/steady-scale/`, the picture `src/pictures/balance.ts`. Shared notes and the rule for this page: [README.md](README.md). Words in **bold** are defined in [CONTEXT.md](../../CONTEXT.md). Issue [#122](https://github.com/aubreyarcangel/funtimemath/issues/122).

**No child has played it.** Everything not marked "owner" below is the orchestrator's judgement, to be tuned by watching the children.

## The owner's choices

- **2026-11-20** (issue #122): a throwaway prototype of a balance game for the equal sign, to try with the two children (branch `claude/wonderful-mendel-7ezs0u`, commit `9529e91`, `src/prototypes/balance/`; its README holds what playing alone showed).
- **2026-11-20**, after opening the prototype: build it as a real game now. The owner has not watched a child play it and has decided none of the points listed under "Open decisions" below.
- **2026-11-20**: the name "Steady scale" is accepted by the owner.

## What changed from the prototype, and why

- **The scale always comes with a written equation.** The prototype began with counters and no equation ("add counters until the pans are the same"). In his lessons the scale is an abstract-stage tool that comes after the frame, the bond and the equation, and is always shown with the equation it stands for (TG K U3 lesson table). Playing the prototype alone also showed that its counters-only screen can be solved by copying the other pan's pattern, with no number.
- **Each side's total is asked before the verdict**, as his child writes each sum under its expression and then judges (TG K U3; G1 U2). This also answers the prototype's finding that a second try on two keys carries no information, and his own rule against taking a guess (R143): the verdict now follows work the child has done.
- **The missing number is the last stage**, in place of the prototype's "make" action at the numerals and equations steps.

## Skills and stages it views

| Skill | Grade | Picture (each pan) | Totals | Stages |
| --- | --- | --- | --- | --- |
| `k-balance-to-5` | K | a **five frame** | 2 to 5 | counters, numerals, missing |
| `k-balance-to-10` | K | a **ten frame** | 6 to 10 (both-sides statements from 3) | counters, numerals, missing |
| `g1-balance-to-20` | 1 | two ten frames, the full one first | 11 to 18 | counters, numerals, missing |

- **No blank stage** (judgement): nothing in his material asks a child to picture both pans.
- **No speed stage.**
- **Addition only.** His scale also subtracts (TG K U4, K U8, G1 U5). The skill model has no taking away within 10, so this is left out; a difference for the owner, below.
- **Prerequisites** (judgement, from his order: frame, bond, equation, then the scale): `k-balance-to-5` opens once `k-join-to-5` has passed every support stage through its gate, the stage that writes `2 + 3 = ☐` included (`prerequisiteStage: 'missing'`). `k-balance-to-10` needs `k-balance-to-5` and `k-join-to-10` the same way; `g1-balance-to-20` needs `k-balance-to-10` and `g1-add-across-10` through counters (the equation stage is asked of the kindergarten prerequisites only). So a kindergarten child meets the scale late. A grade 1 child meets the two kindergarten skills as placement, like every kindergarten skill.

### The statements

A statement has two sides; each side is one number or two numbers added. Three forms:

| Form | Example | Where |
| --- | --- | --- |
| sum first | `3 + 2 = 5`, `3 + 2 = 4` | within 5 (his K U3 picture) |
| total first | `5 = 4 + 1`, `14 = 10 + 4` | all three skills (TG K U7 "put the 5 = 4 + 1 form on show"; G1 U2 "total on the left ... as well as the total on the right") |
| both sides | `2 + 3 = 4 + 1`, `8 + 6 = 10 + 4`, `7 + 6 = 8 + 5` | within 10 and within 20 (TG K U7, K U8, G1 U4) |

- **About half the statements are true** (judgement), so neither key is the safer one (tested through the planner).
- **A false statement differs from a true one in one number**, by 1, except the trap below. Where neither one more nor one less keeps the number from 1 and its side in the skill's range (within 5, `1 + 4 = 5` marked on the 1), the true statement has no false partner.
- **Which statements** (judgement, as built in `src/engine/items.ts`): within 5, every pair with a total of 2 to 5 as the sum first and as the total first, each term marked; within 10, every pair with a total of 6 to 10 as the total first, and both sides from 3 to 10 with the second side the total less one and one (`2 + 3 = 4 + 1`); within 20, the total first as 10 and the ones and as two numbers 2 to 9 across 10, the larger first, and both sides with the larger first. Within 10 and 20 one term of each statement is marked, in turn.
- **The trap** (both sides only): the number straight after the equal sign is the first side's total (`3 + 2 = 5 + 1`), the known error of reading "=" as "the answer comes next" (research, [equal-sign-and-left-right.md](../research/equal-sign-and-left-right.md)).
- Within 20 the second side of a both-sides statement is the make-ten form (`8 + 6 = 10 + 4`), which ties the scale to Make-ten mover, or a neighbouring pair, one number one more and the other one less (`7 + 6 = 8 + 5`). His G1 U4 example `7 + 6 = 5 + 6` is a false statement two apart, which the rule of one does not make.
- Every fact is one true statement, one marked place in it, and for a false statement the number written there instead. The missing stage asks for the number at the marked place, so every fact can be asked at every stage.

## What the child does, and why

### Counters and numerals: true or false

| Part | What the child sees and hears | Answer | Why |
| --- | --- | --- | --- |
| **1. Each side that adds** | The statement along the beam; the scale held flat by two stands (a held beam says nothing: its pointer is out of sight); at the counters stage each side's counters on its pan, at the numerals stage each pan under a plain **cover**. The side asked about is highlighted (its pan, in the highlight gold). "What's 3 plus 2?" | The number pad. The total is then written under that pan; a side of one number has its number written under its pan from the start. | His child writes each sum under its expression first (TG K U3). Asked once for each side that has two numbers; a side that is one number is not asked. |
| **2. The verdict** | The same picture with the totals written. "True, or false? 3 plus 2 is the same as 4." | Two keys, each a word and a small picture: **True** (a balanced scale) and **False** (a tipped scale, drawn the same on every question). | "=" means both sides have the same value (R20). |
| **3. The check** | The stands drop. The beam is balanced with its pointer in the notch, or tips toward the side with more; covers lift. "True. 3 plus 2 is the same as 5." or "False. 3 plus 2 is 5. 5 is not the same as 4." Where both sides add, each is worked out first: "True. 2 plus 3 is 5. 4 plus 1 is 5. 2 plus 3 is the same as 4 plus 1." The celebration card restates only true equations: the statement when it is true, each side that adds with its worth when it is false (`3 + 2 = 5`; for the trap `3 + 2 = 5` and `5 + 1 = 6`). | | Predict, then check (R127). |

### Missing: the number that keeps it balanced

| Part | What the child sees and hears | Answer |
| --- | --- | --- |
| **1. The whole side, if it adds** | The statement with a blank (`3 + 2 = ☐ + 1`, `5 = 4 + ☐`), the scale held, pans covered, the whole side highlighted. "What's 3 plus 2?" | The number pad; the total is written under that side. |
| **2. The missing number** | Its side highlighted. In the first place of its side, as the statement reads: "3 plus 2 is the same as what, plus 1?", "What, plus 2 is the same as 5?". In the second place, "4 plus what" is a phrasing to avoid (R8), so his missing part is asked: "The total is 5. One part is 4. What's the other part?" | The number pad. |
| **3. The check** | The stands drop, covers lift, the beam is balanced: "3 plus 2 is the same as 4 plus 1." (where both sides add, "3 plus 2 is 5. 4 plus 1 is 5." first, as above). | |

His missing number with a scale is asked the same way: what the other side is worth, then how many more are needed (TG G1 U4: "What do you know about the other side?").

### Throughout

- The sides are never called left or right (R16); a side is picked out by a highlight.
- The page holds no answer: each verdict key sends one fixed value whatever the statement, and nothing on the page differs between a true and a false statement before the verdict except the numbers written (tested, as for Match maker).
- Nothing moves while a question is open. The stands drop and the beam moves only after the verdict, or as help.
- The scale moves only on the page it is already on: when the beam is let go, the drawing starts as it was and is let go, so the move is seen; with reduced motion it is let go at once.
- Within 20 each pan's two ten frames sit one over the other on a screen taller than it is wide, side by side otherwise.
- Answers are untimed (R178). Nothing checks how a total was found (R179).

### After a wrong first try (practice and warm-up)

No buzzer, no "wrong" (R177). "Let's look together.", the model, and the same part asked again.

- **A wrong total**: at the counters stage that side's counters stay highlighted, as when it was asked (the help there is the line and the counters in view); at the other stages that pan's cover lifts and stays lifted for the rest of the question. Which earlier part was missed is not kept, so where two totals came before the verdict, both covers stay lifted. A wrong fix: "It's 5. 3 plus 2 is 5."
- **A wrong verdict**: the stands drop and the beam shows the truth, with every cover lifted. The two keys still answer. A wrong fix: "It's false. 3 plus 2 is 5. 5 is not the same as 4."
- **A wrong missing number**: the covers lift. The whole side's counters are on its pan, the other pan holds only the number that is written, and the beam tips toward the whole side. A wrong fix: "It's 4. 3 plus 2 is the same as 4 plus 1.", with the scale balanced.
- Only the first try counts toward mastery.
- A practice question that ends without a celebration (a total shown after a wrong fix, the rest right) says "Next one." with the scale let go and the covers lifted, since the verdict or the missing number was given.
- **Delayed checks and placement** look and sound like practice until the answer; after a wrong part they move on with "Next one." as in the other games. Showing the model after a missed delayed check is decided and not built in any game ([fidelity](../fidelity/README.md) change 24).

## Following his teaching (ADR 0010)

| Rule | What he says or shows | What we do | Source, label |
| --- | --- | --- | --- |
| R20 | "=" is "the same as" from the first equations | Every line that reads the statement aloud says "is the same as" | TG K U3, K U4, G1 U3; teacher guide notes read in full |
| R20 | True or false statements; the total first; an operation on both sides | The three forms above | TG K U3, K U7, K U8, G1 U2, G1 U4; notes read in full |
| | A scale stands for the equal sign: balanced is true, the lower side is the greater value | The same | TG K U3 ("Balanced = true"), K U4; notes read in full |
| | The child writes each side's sum, then judges | Each side's total is asked, then the verdict | TG K U3, G1 U2; notes read in full |
| | A missing number found from the other side | The missing stage | TG G1 U4; notes read in full |
| R127 | Predict, then check | The scale is held until the verdict | rule book |
| R177, R178, R179, R16 | Decided for every game, 2026-11-19 | As above | rule book |
| R41, R92 | Five frame within 5; within 5 before within 10 | A five frame on each pan within 5; the skills in that order | rule book. His scale pictures draw ten frames within 5 while his text says five frame (TG grade K notes) |
| R60 | The total first, once the usual order is solid | Total-first statements from the first skill, which opens only after the join's own equation stage has passed | rule book; **when** is open there |

Research: one randomised trial (ages 7 to 8, tutor-led, four sessions) found practice with these formats beat practice in the usual form on defining "=" and on solving; weak to moderate, abstract and review read, not the paper. One small study put statements on a scale with children in K to grade 2, with no control group. Nothing was tested with a child alone on a tablet ([research](../research/equal-sign-and-left-right.md)).

**Differences**, each for the owner:

- **No taking away** (his K U4, K U8, G1 U5 scales subtract).
- **Stands that hold the beam until the verdict.** His pictures are stills; holding the beam is ours, so the scale cannot be read before the child has answered.
- **A numerals stage with the pans covered.** His scale always shows the frames; covering them follows the app's stages (counters, then numerals).
- **Words and pictures on the verdict keys.** His buttons say "True" and "False"; ours add a small scale to each, because nothing may depend on reading.
- **The words "expression" and "equation"** and the signs `>` and `<` (TG K U4, G1 U2) are not used.
- **His see-saw puzzles** (a missing value on a balanced or tipped beam, with shapes) are not built.

## Open decisions for the owner

1. **When a kindergarten child first meets it**: after the join's equation stage, as above, or earlier.
2. **The verdict keys**: "True" and "False" with a small scale on each.
3. **Asking each side's total first**, on every question.
4. **The mix**: about half true; one false statement in the both-sides form is the trap.
5. **Taking away**: not built.
6. **Stages**: counters, numerals, missing; no blank, no speed.
7. **The tile's colour and the place** in each world.
8. **Which lines count as reading an equation aloud** (R20) is open for every game ([fidelity](../fidelity/README.md) change 15); this page reads every written statement with "is the same as".
