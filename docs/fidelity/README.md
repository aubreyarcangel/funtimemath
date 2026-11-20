# Fidelity check: our games against Greg Tang's teaching

Checked 2026-11-11 by an independent reviewer. Corrected the same day where the rule-book writer ([rules.md](../teaching/rules.md)) found it wrong or overstated, and updated for round 1 (each difference fixed is marked with its commit) against everything in `reference/greg-tang/`: five workshop transcripts (read in full) and nine worksheet PDFs (every page viewed).

Transcript codes: **DT** Downingtown Parent K-2; **BW** Bethlehem Parent K-1; **KE** K-1 Essentials PM; **PD** K-2 Intervention and Enrichment AM; **SC** Manipulatives and Models short clip.

Limits: these are workshops for adults and one week of each puzzle pack. They are not his lesson sequence for children, his tool screens or his online games. The captions are auto-generated and garble some passages.

Since 2026-11-19 his teacher guide (Kindergarten to Grade 2), his teaching tool and his games are in the reference too, recorded in [rules.md](../teaching/rules.md). The rows below are the check of 2026-11-11; where one stated something about him that the new material shows wrong, it is corrected in place and dated. On the same day [ADR 0010](../adr/0010-his-teaching-is-the-reference.md) was amended: a rule may now differ from him where learning-science evidence supports it, and the table at the end also lists the work those rules call for.

## Summary

**Where we match.** Ten frames in horizontal rows, top row first, left to right. Anchor at 5, then 10. "How many" paired with "how many more make 10" (he says starting with the total alone is fine and you "really should be getting to both", R1; we always ask both). Groups, not ones; no scattered counters. One colour for tens and another for ones. Teens as "10 and n". Make-ten by splitting the second number. Predict, then check. Three ways to subtract across 10 (take to ten, take from ten, part and total). The four equation forms of one subtraction picture. Next ten and 56 + 6 / 97 + 7 within 100, which are his own examples. Answers untimed.

**The differences that matter most, ranked.**

1. **No drawn number bond in Make-ten mover.** He says the number bond is the pictorial step. He writes the second number's bond (6 as 2 and 4), circles the ten, then writes two steps: 8 + 2 = 10 and 10 + 4 = 14. We went counters, blank frame, numerals, missing part, and never drew that bond or wrote the two steps. **Fixed in round 1** (commit 89f5814): the bond of the number broken apart and the two steps show with the model after a helped wrong try, with the answer and on the celebration card; subtracting draws its method's bond and steps in its picture. The ten is not circled (R50; see the teaching page).
2. **All three subtraction methods are mixed from the first question.** He calls take-to-ten "the single most important subtraction strategy in first grade" and warns against too many methods too soon. **Fixed in round 1** (commit ce72b1e): take to ten leads; take from ten opens only when take to ten is secure (every support stage through the accuracy gate), and the missing part only when take from ten is.
3. **Make-ten splits the second number only.** His demonstrations do the same, and PD says plainly that grade 1 has three make-ten ways (break the second number, the other direction, and five and five); the captions are garbled only on their order (his guide gives it, 2026-11-19: R69, R72, R73). Ours is a documented choice; "split either number" is listed as a later stage and not built. Not in round 1.
4. **Our missing-part wording is the phrasing he says to avoid.** He prefers "total six, one part five, what's the other part?" to "five plus what equals six". We said "8 and what make 14?" and "How many and 8 make 14?", and never said "part" or "total" aloud. **Fixed in round 1** (commit 89f5814): every missing part is "The total is 14. One part is 8. What's the other part?", with the total and the parts labelled on screen (R55). "Number bond" is still not said aloud.
5. **Bond builder never asks two parts for the total, and starts with the missing part.** His order puts two parts to the total first (inferred from "result unknown first" and a K worksheet, R105). **Fixed in round 1** (commit b134f83): a join skill in each range comes before the split skill.

**Things he teaches in K-1 that we don't have.** Comparing two quantities side by side (more, fewer, how many more). Counting sequences and one more or less. "Shift a ten" with number bonds (43 as 40 and 3, then 30 and 13), which is regrouping and not his "Shift left" lessons (section 6). Subtraction within 100 (25 − 6, 84 − 9). Subitizing past 20. Equal groups beyond one celebration line. Word problems (already our planned strand). Real cubes before the screen.

**He is silent on:** delayed checks, the voice gate, the hub, play breaks and tap pads. Corrected 2026-11-19: his lesson games show a star count, and his guide suggests covering the concrete model (rules Q16); his tool offers a 3-second flash among static, 3, 2, 1 and 1/2 s, 2 s by default, and his grade 1 guide says 2 s (R115, R118); 1 s and 0.5 s for teens by the end of kindergarten, and not half a second at the start of the year, stand (R116).

**Cannot settle from this material.** Whether two ten frames sit stacked or side by side (one workshop says "move up from the bottom", a lesson title says "shift left"). His tool screens. His kindergarten sequence. Whether predict-then-check works at age 5. His online games. (2026-11-19: his kindergarten sequence is settled, R170; his tool and games are recorded in words, rules Q3, Q24; the two-frame layout is still open, rules Q1.)

## 1. Ten frames

| Item | What he says or shows | What we do | Verdict |
| --- | --- | --- | --- |
| Orientation | Horizontal rows, because children read left to right; say "top" and "bottom", not left and right (SC, PD, DT) | Two horizontal rows of five; no line says left or right | Matches |
| Fill order | Top row first, left to right; anchor at 5 so the child need not count (SC; K worksheets) | Same | Matches |
| Five frame | Calls each row a "five frame"; K sheets use both a one-row strip of five (02tt10 p.6) and a two-row frame for small numbers (02ww10 p.4) | One-row five frame for 1 to 5, ten frame for 6 to 10 | Matches one of his two forms; choosing one form is our judgement (R41) |
| Anchor at 5 then 10 | Everything at five first, then ten (BW, KE; SC "we anchor it five") | Skills run to 5, then 6 to 10, then more to 10 | Matches |
| "How many" with "how many more" | Starting with the total alone is fine; "you really should be getting to both" (PD) | Every "see" question asks both | Matches the aim |
| Wording | "What goes with eight?", "Add how many to make 10?", "how many more makes 10" | "How many more make 10?"; "What goes with 8 to make 10?" (was "8 needs how many to make 10?", changed in round 1) | Matches |
| Flashing | One of a few tools he'd have every class use daily; teacher sets the display time; 1 s and 0.5 s with teens by end of K; K subitizes to 100 over the year (PD, KE). Added 2026-11-19: his tool offers static, 3, 2, 1 and 1/2 s, 2 s by default (R115) | Display 3 s down to 0.5 s by accuracy; answers never timed; K capped at teens | Matches on principle. The 3 s start is one of his tool's choices (R118, corrected 2026-11-19). Differs on the range. Our design doc says durations "rest on his practice", which overstates it |
| Counting | Fine at the start, then think in groups; counting "10, 11, 12" for 10 and 2 misses the K standard | Structured frames, short flash | Matches |
| Comparing | "You only build number sense by comparing"; keep 8 and 9 up together (KE, BW) | One quantity at a time | Differs; an omission |

## 2. Teen numbers

| Item | What he says or shows | What we do | Verdict |
| --- | --- | --- | --- |
| Wording | "A 10 and a 2 is called 12" (DT, BW, PD) | "A 10 and a 4 is called 14", "What's a 10 and a 4 called?" (was "10 and 4 make 14", changed in round 1) | Matches |
| Colour of the ten | Same colour for tens, another for ones (PD, BW); only PD says a multicoloured ten is "not unitizing" | Full ten purple, ones teal, everywhere | Matches |
| Two frames | "Move it up from the bottom" (BW) but lesson title "Shift left" (PD); a grade 1 card stacks them. 2026-11-19: his tool's lessons are now recorded in words: side by side for the make-ten move, stacked for teens (rules Q1, Q24) | Ten on the left, ones on the right | Cannot tell; his material points both ways (rules Q1, conflicts table) |
| Mastery | Teens without counting by end of K | Same | Matches |

## 3. Number bonds

| Item | What he says or shows | What we do | Verdict |
| --- | --- | --- | --- |
| Drawing | One symbol from K to high school (PD; its shape is garbled in the captions). The shape with joining lines, total on top and parts below, is seen only on a K worksheet (02tt30 p.6). 2026-11-19: the total is on top everywhere (R52), but his guide changes the drawn form with age, circles in K and the "^" later (R54) | Since round 1: total on top, smaller parts below, joined by lines, in every game that draws a bond | Matches R52, R53. One shape for all ages is a deliberate difference from him (R54, owner decision 2026-11-19) |
| Vocabulary | Part, part, total; number bond (KE, PD, SC) | Since round 1 "total" and "part" are said, and labelled on screen (R55); "number bond" is not said | Matches on part and total |
| Which unknown, in what order | Result unknown first in K, then change, then start (optional in grade 1). For bonds, two parts to the total first (inferred, R105) | Since round 1 a join skill (two parts to the total) comes before each split skill | Matches the inferred order |
| Missing-part phrasing | Avoids "5 plus what equals 6" (KE) | Since round 1 "The total is 5. One part is 2. What's the other part?" | Matches |
| Equations from one bond | Four main forms; wants two or three seen, not all (KE). Later "15 = 10 + 5" | Exactly his four for subtraction; never total-first | Matches the four; no total-first form |
| Equal groups | "Two groups of four", constantly | One celebration line for equal parts | Matches wording; lighter weight, documented |
| Doubles | A double as the go-to bond is a mistake; expanded form first (KE, PD) | Since round 1 a double is never the first question of a bond stage a child has not answered; otherwise doubles are ordinary items | Matches on "not first" |
| All the ways | Know all ways to make 9, not only 5 and 4 (SC) | All splits of each total | Matches |

## 4. Make-ten addition

| Item | What he says or shows | What we do | Verdict |
| --- | --- | --- | --- |
| Which number breaks | Demonstrations break the second: 8 + 7, 8 + 6, 7 + 4, 9 + 6, 37 + 8, 56 + 6, 97 + 7. PD says plainly there are three make-ten ways in grade 1 (also breaking the first number, and 5 + 5); the captions are garbled only on their order (his guide gives it, 2026-11-19: R69, R72, R73) | Second number only | Matches his demonstrations; differs from his fuller grade 1 set. Documented |
| The move | Counters that will move are highlighted, then fill the frame, then add the rest | Child says how many fill the ten; the group lifts and settles; then "10 and 4" | Matches on moving one group. Ours puts the second number in a plain place, not a second frame; documented |
| Bond under the number | Written: 6 as 2 and 4; circle the ten | Since round 1 the bond of 6 as 2 and 4 beside the steps (not under the 6), with the model and on the celebration card; the ten is not circled | Matches the bond; differs on its place and the circle (teaching page) |
| Equations | Two steps: 8 + 2 = 10, then 10 + 5 = 15 | Since round 1 both steps are written and said in order in the celebration, and written with the model after a helped wrong try | Matches |
| Two-part question | "What goes with 8?", move, then "10 and n"; "we always predict, then we do it" | Same order, predict first | Matches |
| His "Shift left" lessons | Two grade 1 lessons in his "add to 20" unit, "Shift left with 10 frames" and then "Shift left with a number bond", known only from what he says while clicking through them. The first: "What goes with eight?", a prompt to add how many to make 10, the ten fills, then the rest: "10 plus one, it's called 11". The second: "What goes with seven to make 10?", circle the ten, write the equation. Source: PD near "Shift left with 10 frames" (**full text read**; the second title is garbled in the captions, but he names the two lessons "10 frames, number bonds") | Adding across 10 (`g1-add-across-10`): the same make-ten in the same order. Nothing to build | Matches on the make-ten and its order; the ten is not circled (row "Bond under the number"). That these lessons are the make-ten was **inferred** from his narration; since 2026-11-19 his guide says so ("the first make-10 strategy is called the shift left strategy", R69), and his tool's lesson is recorded in words with one picture of its screen (rules Q24, R165) |
| Concrete, pictorial, abstract | All three shown together in a lesson; visualise with eyes closed, then check | Counters, blank frame, numerals, missing part, one after another; since round 1 the bond and the steps join the counters model | Partly matches |
| Real objects first | Real cubes and frames on the desk at first | Screen only, with an off-screen prompt | Differs, partly bridged |

## 5. Subtraction across 10

| Item | What he says or shows | What we do | Verdict |
| --- | --- | --- | --- |
| Ways shown | Take the ones to reach ten, then from the ten; take from the ten (top row); think part and total; equal groups; compensation as enrichment only | Take to ten, take from ten, missing part | Matches the first three |
| Names | The first is "the make 10 strategy for subtraction"; others unnamed. Corrected 2026-11-19: his guide names them too, the from 10 strategy and the missing part strategy (R12) | Internal names only; "14 take away 6. How many are left?" (was "14 take away 6 is how many?", changed in round 1) | Differs: no way is named to the child. R12, decided 2026-11-19, names them as he does (change 17) |
| Most important | Take to ten is "the single most important subtraction strategy in first grade" (BW) | Since round 1 take to ten leads | Matches |
| How many methods | "Less is more, but the right less" (DT) | Since round 1 one at a time: the next only when the one before is secure | Matches |
| Where taken counters go | Crossed off or removed | Moved to a dashed place; the rest covered | Differs; documented |
| Predicting | "Show me" how you'd take it, then check | The app makes the moves; the child says what is left | Differs; documented |

## 6. Within 100

| Item | What he says or shows | What we do | Verdict |
| --- | --- | --- | --- |
| Next ten | "56 plus... what do you hope I put up? Four"; 37 + 8; 97 + 7 | Next ten; add across the next ten | Matches |
| Subtraction within 100 | 25 − 6, 52 − 5, 84 − 9, 103 − 8 | None | Differs; our grade cap |
| Shift a ten | Regrouping: break a number into tens and ones, then move one ten to the ones, 43 as 40 and 3, then 30 and 13 (R19, R85; his lessons "Shift within 50" and "Shift 10 pro"). To subtract when the ones are too few, 73 is 70 and 3 or 60 and 13 (R86). A grade 1 skill (R101), his "second most important tool" after subitizing (R87). Source: DT, PD (**full text read**); the rules are **plain** | None; not built | Differs; an omission |
| Tens | One colour for tens, another for ones | Small purple ten frames and a working frame | Matches on colour; small frames are ours |
| Answering | Expanded form first (30 and 1) | Tens row and ones row; "90 and 4" | Matches in thinking |

**Two things called "shift".** He uses the word for two skills. "Shift left" (section 4) is the make-ten within 20, which adding across 10 builds. Shift a ten (above) is regrouping within 100, which nothing builds. Only the word links the two names. Reading "Shift left" as the make-ten was an inference from what he says while demonstrating; since 2026-11-19 his guide confirms it (R69), and his tool's lessons are recorded in words (rules Q24).

## 7. Sequence

- **Kindergarten**: within 5 and 10, all ways to make 10, teens by the end of the year. We match on those. He also subitizes to 100, compares and counts; we don't.
- **Grade 1**: add to 20 with make-ten, subtract across 10, then add and subtract within 100. We match except for subtraction within 100, shift a ten (regrouping) and word problems.
- **Catching up**: a child behind in kindergarten stays behind. Our grade 1 child starts with a kindergarten placement check, which fits.

## 8. What he warns against

| Warning | Do we do it? |
| --- | --- |
| Counting by ones | No |
| Scattered counters | No |
| Abstract too soon | Numerals come only after counters pass; since round 1 the bond and the steps come with the model |
| Too many methods too soon | No, since round 1: one subtraction method at a time |
| Timed pressure | No; answers are untimed |
| Loose flip counters | No |

## 9. Worksheets

The kindergarten and grade 1 sheets practise ten-frame reading, making ten and teens, bonds, facts within 10 and across 10, counting sequences, comparisons, place-value statements, word problems and picture graphs. Our notation is compatible where the skills overlap: horizontal ten frames filled top row first, horizontal equations with a blank.

Layout cautions, for the originality rule, not as goals:

- The joined bond (a total over two parts, joined by lines) is standard notation that he uses; ADR 0010 says it is used the way he uses it, so ours is drawn joined. What is not copied is any page: his grids of bonds with finger pictures, his headers and boxes.
- His Total over Start and More box: we don't use it and shouldn't.

## 10. Vocabulary

| His words to the child | Ours |
| --- | --- |
| "What goes with eight?", "think 10", "make 10 strategy" | "What goes with 8 to make 10?" (round 1) |
| "A 10 and a 5 is called 15" | "A 10 and a 4 is called 14", "What's a 10 and a 4 called?" (round 1) |
| Part, total, number bond, "the other part" | "The total is 14. One part is 8. What's the other part?" (round 1); "number bond" not said |
| Take away, "how many are left" | "14 take away 6. How many are left?" (round 1) |
| Shift a ten, break apart, think in groups | None |
| "Two groups of four" | "Two groups of 3 is 6", for equal parts only (round 1) |
| More, fewer, how many more | None |
| "How do you know?" | No explain prompt; the reveal is the self-check |

## Changes that would bring us closer, to him or to the evidence

Rows 1 to 14 bring a game closer to his teaching (2026-11-11). From row 15 (2026-11-19) each row is the work a decided rule in [rules.md](../teaching/rules.md) calls for, whether the rule follows him or differs from him on evidence; the rule number says which, and each row says what the code does today.

| # | Change | Size | Conflicts with a standing rule? |
| --- | --- | --- | --- |
| 1 | Draw the second number's bond (6 as 2 and 4) and write the two make-ten steps, at the numerals and missing stages and in the celebration | Medium | No. **Done** (89f5814) |
| 2 | Lead subtraction with take to ten; bring in take from ten and missing part later | Medium | No. **Done** (ce72b1e) |
| 3 | Reword missing-part lines in his words ("The total is 14. One part is 8. What's the other part?") | Small | No. **Done** (89f5814) |
| 4 | Add two-parts-to-total questions in Bond builder before the missing part | Small to medium | No. **Done** (b134f83) |
| 5 | Add "split the first number" and a 5 + 5 view as the deeper make-ten stage | Large | No |
| 6 | Add a compare view: which is more, how many more | Large | No |
| 7 | Use equal groups more than one celebration line | Small to medium | No |
| 8 | Add a real-cubes step in the grown-up routine when a skill first appears | Small | No |
| 9 | Introduce "part", "total" and "number bond" aloud | Small to medium | No. **Done for "part" and "total"** (89f5814); "number bond" is not said |
| 10 | Add total-first equations (14 = 8 + 6) (R20, R60; see row 15) | Small | No |
| 11 | Subtraction within 100 (R81) and shift a ten, the regrouping of section 6 (R85, R86) | Large | Yes: ADR 0001 caps grade 1 at adding within 100 |
| 12 | Subitize past 20 in kindergarten | Medium | Yes: ADR 0001 caps kindergarten |
| 13 | Correct the design doc's claim that flash durations "rest on his practice" | Small | No. **Done** (c67c87b) |
| 14 | His "Shift left" lessons are now recorded in words (rules Q1, Q24, 2026-11-19): his tool draws the make-ten move side by side and teens stacked. The owner looks at that to settle the two-frame orientation. The lessons themselves need no change: adding across 10 builds their make-ten (section 4) | Small | No |
| 15 | Mix in equations with operations on both sides and true or false equations beside row 10's total-first forms, and read "=" aloud as "is the same as" (R20). Today every written equation has the operation on the left of "=" (8 + 6 = ☐, 14 − ☐ = 8, ☐ + 8 = 14), and there are no true or false items. No line says "equals"; the lines that read a card's equation use "is" ("8 plus 6 is 14.", "14 take away 6 is 8.", the two steps "8 plus 2 is 10. Then 10 plus 4 is 14."), and a join is said with "make" ("2 and 3 make 5."), which R20 keeps. Which "is" lines change is for the owner | Medium | No |
| 16 | After every answer to a flash, show the picture again and let it stay; add "look again"; count a look again as help used (R117). Today, in Flash frame and in Bond builder's fast stage, the picture already comes back after a right answer (for "how many more", and in the celebration) and after a helped wrong first try, and stays; after a wrong answer on a delayed check or placement nothing is shown ("Next one."). There is no way to ask for the picture again ([app.md](../app.md) Interpretation 2), and the engine has nothing that records a replay | Medium | Not if a delayed check offers no look again ([ADR 0002](../adr/0002-mastery-accuracy-window-plus-delayed-checks.md): checks are unhelped). Whether a check shows the picture after a miss is for the owner. Changes app.md Interpretation 2 |
| 17 | Name the subtraction ways to the child as he does: the make 10 strategy, the from 10 strategy, the missing part strategy (R12). Today no spoken or written line names any way, the make 10 strategy included; the names are skill ids only (`g1-subtract-across-10`, `g1-subtract-from-ten`, `g1-subtract-missing-part`) | Small | No |
| 18 | Add a last stage in which the child chooses the way, once every way is secure (R135). Today each subtracting method is its own skill, met one at a time, with no point where the child picks; adding has one way only (row 5) | Large | Possibly: [ADR 0001](../adr/0001-grade-caps-and-depth-stages.md) and the glossary name four support stages (counters, blank frame, numerals, missing part); a choice stage is a new kind of stage or a skill of its own. Settle its shape first |
| 19 | In kindergarten, teach 6 to 10 as "5 and some more" explicitly, unflashed, before 6 to 10 are flashed (R180). Today `k-see-6-to-10` flashes from its first (counters) stage (`flashCounters: true` in `src/engine/skills.ts`) once `k-see-to-5` passes its counters stage, and no line says "5 and some more"; its celebration says the pair to 10 ("7 and 3 make 10.") | Medium | No |
| 20 | Never block or penalise counting on (R179). Nothing to build today: answers are untimed, response times are recorded but used by nothing (`src/engine/record.ts`), and no game checks how an answer was reached. Listed so that a later speed or method check keeps it true | None | No |
| 21 | Let `src/games/spoken.test.ts` allow "less" with numbers (R15). Today its avoid table bans "less" in any line, citing R15 (line 31). No line says "less", so it passes; it is stricter than the rule, and needs changing only before a line uses "less" with a number | Small | No |
| 22 | Let `src/games/spoken.test.ts` allow "left" and "right" alongside a highlight from grade 1 (R16). Today its avoid table bans both words for every grade, citing R16 and R139 (line 32). No line says them, so it passes; it needs changing only before a grade 1 line uses them | Small | No |
| 23 | Word the two make-ten steps as his tool's prompts, how many to make 10, then how many more, with no names (R10, R165). Today the counters stage asks "What goes with 8 to make 10?" (R2), then the total ("What's a 10 and a 4 called?"); the rest ("how many more") is never asked; the celebration says the steps as equations, "8 plus 2 is 10. Then 10 plus 4 is 14.", with no names. `src/voice/catalogue.test.ts` (lines 54 and 55) and `src/games/spoken.test.ts` (line 195) hold that line under R10. Which lines change is for the owner | Small to medium | No |
| 24 | After a wrong answer, show the model and let the child try again (R177). Today a practice or warm-up question already does: a wrong first try brings the model into view with "Let's look together" and the question again, and a wrong second try shows the answer with the model, then goes on (`hints` true for practice and warm-up, `src/engine/plan.ts` line 61; `src/session/runner.ts` lines 199 to 209). A wrong answer on a delayed check or a placement question shows nothing and allows no second try: the question ends at once, the picture stays as it was asked (a flashed picture stays hidden) and the line is "Next one." (`src/session/runner.ts` line 208; the `moveOn` case in each game's `present.ts`) | Small to medium | Yes, for checks: [ADR 0002](../adr/0002-mastery-accuracy-window-plus-delayed-checks.md) makes delayed checks unhelped, so a second try there conflicts with it; placement questions are unhelped too (`src/engine/plan.ts` line 34). Whether a check or placement question shows the model after a miss is for the owner |

Not recommended: timing answers, or copying his Start/More/Total box or any worksheet page layout. (The joined bond itself is standard notation, drawn the way he draws it: ADR 0010.)
