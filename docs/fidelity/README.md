# Fidelity check: our games against Greg Tang's teaching

Checked 2026-11-11 by an independent reviewer. Corrected the same day where the rule-book writer ([rules.md](../teaching/rules.md)) found it wrong or overstated, and updated for round 1 (each difference fixed is marked with its commit) against everything in `reference/greg-tang/`: five workshop transcripts (read in full) and nine worksheet PDFs (every page viewed).

Transcript codes: **DT** Downingtown Parent K-2; **BW** Bethlehem Parent K-1; **KE** K-1 Essentials PM; **PD** K-2 Intervention and Enrichment AM; **SC** Manipulatives and Models short clip.

Limits: these are workshops for adults and one week of each puzzle pack. They are not his lesson sequence for children, his tool screens or his online games. The captions are auto-generated and garble some passages.

## Summary

**Where we match.** Ten frames in horizontal rows, top row first, left to right. Anchor at 5, then 10. "How many" paired with "how many more make 10" (he says starting with the total alone is fine and you "really should be getting to both", R1; we always ask both). Groups, not ones; no scattered counters. One colour for tens and another for ones. Teens as "10 and n". Make-ten by splitting the second number. Predict, then check. Three ways to subtract across 10 (take to ten, take from ten, part and total). The four equation forms of one subtraction picture. Next ten and 56 + 6 / 97 + 7 within 100, which are his own examples. Answers untimed.

**The differences that matter most, ranked.**

1. **No drawn number bond in Make-ten mover.** He says the number bond is the pictorial step. He writes the second number's bond (6 as 2 and 4), circles the ten, then writes two steps: 8 + 2 = 10 and 10 + 4 = 14. We went counters, blank frame, numerals, missing part, and never drew that bond or wrote the two steps. **Fixed in round 1** (commit 89f5814): the bond of the number broken apart and the two steps show with the model after a helped wrong try, with the answer and on the celebration card; subtracting draws its method's bond and steps in its picture. The ten is not circled (R50; see the teaching page).
2. **All three subtraction methods are mixed from the first question.** He calls take-to-ten "the single most important subtraction strategy in first grade" and warns against too many methods too soon. **Fixed in round 1** (commit ce72b1e): take to ten leads; take from ten opens only when take to ten is secure (every support stage through the accuracy gate), and the missing part only when take from ten is.
3. **Make-ten splits the second number only.** His demonstrations do the same, and PD says plainly that grade 1 has three make-ten ways (break the second number, the other direction, and five and five); the captions are garbled only on their order. Ours is a documented choice; "split either number" is listed as a later stage and not built. Not in round 1. **The other direction built** (issue #10, after round 1; see section 4, "The other direction"); five and five built since (issue #18; see section 4, "Five and five").
4. **Our missing-part wording is the phrasing he says to avoid.** He prefers "total six, one part five, what's the other part?" to "five plus what equals six". We said "8 and what make 14?" and "How many and 8 make 14?", and never said "part" or "total" aloud. **Fixed in round 1** (commit 89f5814): every missing part is "The total is 14. One part is 8. What's the other part?", with the total and the parts labelled on screen (R55). "Number bond" is still not said aloud.
5. **Bond builder never asks two parts for the total, and starts with the missing part.** His order puts two parts to the total first (inferred from "result unknown first" and a K worksheet, R105). **Fixed in round 1** (commit b134f83): a join skill in each range comes before the split skill.

**Things he teaches in K-1 that we don't have.** Counting sequences and one more or less. "Shift a ten" with number bonds (43 as 40 and 3, then 30 and 13), which is regrouping and not his "Shift left" lessons (section 6). Subtraction within 100 by any method but take to ten (take from ten and the missing part; take to ten within 100 is built, issue #12), and past 100 (103 − 8). Equal groups beyond one celebration line. Word problems (already our planned strand). Real cubes before the screen.

**He is silent on:** delayed checks, covers, the voice gate, rewards, the hub, play breaks, tap pads, and our 3-second starting flash (he gives only 1 s and 0.5 s for teens by the end of kindergarten, and says half a second is not for the start of the year).

**Cannot settle from this material.** Whether two ten frames sit stacked or side by side (one workshop says "take two from the bottom and move it up", a lesson title says "shift left"). His tool screens. His kindergarten sequence. Whether predict-then-check works at age 5. His online games.

## 1. Ten frames

| Item | What he says or shows | What we do | Verdict |
| --- | --- | --- | --- |
| Orientation | Horizontal rows, because children read left to right; say "top" and "bottom", not left and right (SC, PD, DT) | Two horizontal rows of five; no line says left or right | Matches |
| Fill order | Top row first, left to right; anchor at 5 so the child need not count (SC; K worksheets) | Same | Matches |
| Five frame | Calls each row a "five frame"; K sheets use both a one-row strip of five (02tt10 p.6) and a two-row frame for small numbers (02ww10 p.4) | One-row five frame for 1 to 5, ten frame for 6 to 10 | Matches one of his two forms; choosing one form is our judgement (R41) |
| Anchor at 5 then 10 | Everything at five first, then ten (BW, KE; SC "we anchor it five") | Skills run to 5, then 6 to 10, then more to 10 | Matches |
| "How many" with "how many more" | Starting with the total alone is fine; "you really should be getting to both" (PD) | Every "see" question asks both | Matches the aim |
| Wording | "What goes with eight?", "Add how many to make 10?", "how many more makes 10" | "How many more make 10?"; "What goes with 8 to make 10?" (was "8 needs how many to make 10?", changed in round 1) | Matches |
| Flashing | One of a few tools he'd have every class use daily; teacher sets the display time; 1 s and 0.5 s with teens by end of K; K subitizes to 100 over the year (PD, KE) | Display 3 s down to 0.5 s by accuracy (to 1 s for quantities past 20); answers never timed; K sees quantities to 100 (issue #13, below) | Matches on principle. Partly matches on the range since issue #13 (section 6b). Differs on the 3 s start. Our design doc says durations "rest on his practice", which overstates it |
| Counting | Fine at the start, then think in groups; counting "10, 11, 12" for 10 and 2 misses the K standard | Structured frames, short flash | Matches |
| Comparing | "You only build number sense by comparing"; keep 8 and 9 up together (KE, BW) | Flash frame shows one quantity at a time; Match maker (issue #14) shows two, box over box (section 11) | Matches in Match maker |

## 2. Teen numbers

| Item | What he says or shows | What we do | Verdict |
| --- | --- | --- | --- |
| Wording | "A 10 and a 2 is called 12" (DT, BW, PD) | "A 10 and a 4 is called 14", "What's a 10 and a 4 called?" (was "10 and 4 make 14", changed in round 1) | Matches |
| Colour of the ten | Same colour for tens, another for ones (PD, BW); only PD says a multicoloured ten is "not unitizing" | Full ten purple, ones teal, everywhere | Matches |
| Two frames | "Take two from the bottom and move it up" (BW) but lesson title "Shift left" (PD; the title only, no screens of it are in the material, rules Q24); a grade 1 card stacks them | Ten on the left, ones on the right | Cannot tell; his material points both ways |
| Mastery | Teens without counting by end of K | Same | Matches |

## 3. Number bonds

| Item | What he says or shows | What we do | Verdict |
| --- | --- | --- | --- |
| Drawing | One symbol from K to high school (PD; its shape is garbled in the captions). The shape with joining lines, total on top and parts below, is seen only on a K worksheet (02tt30 p.6) | Since round 1: total on top, smaller parts below, joined by lines, in every game that draws a bond | Matches (R52 to R54) |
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
| Which number breaks | Demonstrations break the second: 8 + 7, 8 + 6, 7 + 4, 9 + 6, 37 + 8, 56 + 6, 97 + 7. PD says plainly there are three make-ten ways in grade 1 (also breaking the first number, and 5 + 5); the captions are garbled only on their order | Second number first; since issue #10 also the first number, and since issue #18 five and five, each its own later skill (next rows) | Matches his demonstrations; since issue #18 all three of his grade 1 ways. Documented |
| The other direction | **His design** (PD, **auto-captions**): for 9 + 6 he sets "move one to the nine" against "move four to the six", says the child who "always moves to the bigger number" is stuck "when the numbers get bigger", that "we wanna go the other direction", and shows "move those four down here ... breaking the nine apart into a five and a four and there's your 10". The captions are garbled in places, so which number breaks is a reading of them; nothing in the material contradicts it | `g1-add-across-10-other-way`: the first number broken and a part moved to fill the second's ten, with the first way's stages, help, work and wording ("What goes with 6 to make 10?", the 9 as 4 and 5, 6 + 4 = 10, 10 + 5 = 15). **Owner decisions** (2026-11-11): the direction, on the captions' reading; it opens once the first way's four support stages pass the accuracy gate. **Owner decisions** too (2026-11-11): the part moved is at most 5 (26 facts); one way per question, review may mix the ways; it is the last of the game's skills, so the focus once open. **Our judgement**: no doubles; the missing stage asks the first number; the 9 in a place on the left and the 6 on a ten frame on the right, side by side (his 6 is on a second frame below, "down here"); the order of his three ways (Q6) | Matches on the move and its reason, as far as captions can show. The direction rests on auto-captions; the gating, order and picture are ours |
| Five and five | **His design** (PD, **auto-captions**): the "third strategy in my grade one curriculum", for when "you're too lazy to move anything": "Do you see a 10? Where's the 10?", "there's a five and there's a five", the nine as "five and a four and the six as a five and a one"; it needs "an extra number bond" and "an extra equation", taught because two-digit sums come next. No page or screen shows its layout | `g1-add-across-10-five-and-five`: both numbers on ten frames, nothing moves, the top rows turn the tens colour; "The top rows make 10. How many are in the bottom rows?", then "What's a 10 and a 5 called?"; the work is the two bonds beside 5 + 5 = 10, 4 + 1 = 5, 10 + 5 = 15. **Owner decisions**: two bonds beside the steps (2026-11-11); layout B, the bonds side by side; telling the child where the ten is instead of asking "Where's the 10?" (a pad cannot point; a difference from his question); listed last; the missing stage asks the second number (2026-11-12). **Our judgement**: the steps' form, both numbers 6 to 9 (16 facts), the two frames side by side | Matches on the idea, the two bonds and the reason, as far as captions can show; the question asked and the layout are ours |
| The move | Counters that will move are highlighted, then fill the frame, then add the rest | Child says how many fill the ten; the group lifts and settles; then "10 and 4" | Matches on moving one group. Ours puts the second number in a plain place, not a second frame; documented |
| Bond under the number | Written: 6 as 2 and 4; circle the ten | Since round 1 the bond of 6 as 2 and 4 beside the steps (not under the 6), with the model and on the celebration card; the ten is not circled | Matches the bond; differs on its place and the circle (teaching page) |
| Equations | Two steps: 8 + 2 = 10, then 10 + 5 = 15 | Since round 1 both steps are written and said in order in the celebration, and written with the model after a helped wrong try | Matches |
| Two-part question | "What goes with 8?", move, then "10 and n"; "we always predict, then we do it" | Same order, predict first | Matches |
| His "Shift left" lessons | Two grade 1 lessons in his "add to 20" unit, "Shift left with 10 frames" and then "Shift left with a number bond", known only from what he says while clicking through them. The first: "What goes with eight?", a prompt to add how many to make 10, the ten fills, then the rest: "10 plus one, it's called 11". The second: "What goes with seven to make 10?", circle the ten, write the equation. Source: PD near "Shift left with 10 frames" (**full text read**; the second title is garbled in the captions, but he names the two lessons "10 frames, number bonds") | Adding across 10 (`g1-add-across-10`): the same make-ten in the same order. Nothing new to build for these two lessons; ours breaks the second number only, which differs from his fuller grade 1 set (section 4, "Which number breaks") | Matches on the make-ten and its order; the ten is not circled (row "Bond under the number"). That these lessons are the make-ten is **inferred** from his narration. No screens of them have been supplied (rules Q24), so their look cannot be compared |
| Concrete, pictorial, abstract | All three shown together in a lesson; visualise with eyes closed, then check | Counters, blank frame, numerals, missing part, one after another; since round 1 the bond and the steps join the counters model | Partly matches |
| Real objects first | Real cubes and frames on the desk at first | Screen only, with an off-screen prompt | Differs, partly bridged |

## 5. Subtraction across 10

| Item | What he says or shows | What we do | Verdict |
| --- | --- | --- | --- |
| Ways shown | Take the ones to reach ten, then from the ten; take from the ten (top row); think part and total; equal groups; compensation as enrichment only | Take to ten, take from ten, missing part | Matches the first three |
| Names | The first is "the make 10 strategy for subtraction"; others unnamed | Internal names only; "14 take away 6. How many are left?" (was "14 take away 6 is how many?", changed in round 1) | Matches |
| Most important | Take to ten is "the single most important subtraction strategy in first grade" (BW) | Since round 1 take to ten leads | Matches |
| How many methods | "Less is more, but the right less" (DT) | Since round 1 one at a time: the next only when the one before is secure | Matches |
| Where taken counters go | Crossed off or removed | Moved to a dashed place; the rest covered | Differs; documented |
| Predicting | "Show me" how you'd take it, then check | The app makes the moves; the child says what is left | Differs; documented |

## 6. Within 100

| Item | What he says or shows | What we do | Verdict |
| --- | --- | --- | --- |
| Next ten | "56 plus... what do you hope I put up? Four"; 37 + 8; 97 + 7 | Next ten; add across the next ten | Matches |
| Subtraction within 100 | 25 − 6, 52 − 5, 84 − 9, 103 − 8 | Take to ten within 100, 21 to 99 (issue #12, branch `feat/12-subtract-within-100`): the ones first, then the rest from a ten. Take from ten and the missing part within 100 are later tickets; 103 − 8 is past the cap (owner decision) | Matches for take to ten, to 99; differs for the rest |
| Shift a ten | Regrouping: break a number into tens and ones, then move one ten to the ones, 43 as 40 and 3, then 30 and 13 (R19, R85; his lessons "Shift within 50" and "Shift 10 pro"). To subtract when the ones are too few, 73 is 70 and 3 or 60 and 13 (R86). A grade 1 skill (R101), his "second most important tool" after subitizing (R87). Source: DT, PD (**full text read**); the rules are **plain** | None; not built | Differs; an omission |
| Tens | One colour for tens, another for ones | Small purple ten frames and a working frame | Matches on colour; small frames are ours |
| Answering | Expanded form first (30 and 1) | Tens row and ones row; "90 and 4" | Matches in thinking |

**Two things called "shift".** He uses the word for two skills. "Shift left" (section 4) is the make-ten within 20, which adding across 10 builds. Shift a ten (above) is regrouping within 100, which nothing built at this check (since 2026-11-12, issue #11 part A builds it within 50 in Make-ten mover; choosing the bond to subtract with, R86, is still to come). That these are two separate skills, linked only by his use of the word "shift", is an inference: he uses the word broadly (PD: "Shifting. So shifting is everything"), and the rule book gives no statement of his that separates them. Reading "Shift left" as the make-ten is also an inference, from what he says while demonstrating. No screens of those lessons have been supplied (rules Q24).

## 6b. Quantities to 100 in kindergarten (issue #13)

Source: one transcript, PD. Its captions are **auto-generated** and garbled in places; the quotes are the captions' words. The ranges come from a custom range setting in his subitizing tool ("where at the C level, what do you notice is the range of numbers 20 to 50? Say it was later in the year ... would've set it to 50 to a hundred"); that passage names no grade, and in it he picks circles, not ten frames. The ten frames and the full top row come from flashes of 63 and 82 shown to the adults in the room. The 82 flash, and "did you know the top row was full?" said of it, come after "It is now later in the year first grade I'd say, can you write me an equation?", so that flash is framed as grade 1 later in the year, not kindergarten. Kindergarten rests on two other passages: "we subitize in K up to 100" and "if that feels like a stretch for K to subitize up to 100 in one second ... you can certainly do it by the end of K". In the same transcript he lists subitizing lessons and says "This is all in grade one and we subitize starting in K." It leaves unclear which grade's lessons hold the 20 to 50 and 50 to 100 ranges, and whether the range setting he shows is a kindergarten one. Details and each stage's support: [the teaching page](../teaching/flash-frame.md#quantities-to-100-issue-13).

| Item | His design (PD) | What we do | Verdict |
| --- | --- | --- | --- |
| Range and order | His tool's range setting: "the range of numbers 20 to 50", "later in the year ... 50 to a hundred" (grade not stated); separately, "we subitize in K up to 100", "gradually" | `k-see-21-to-50`, then `k-see-51-to-100`, in kindergarten | Partly matches: the ranges are taken from his tool's setting, whose grade is not stated; placing them in kindergarten is our reading of his kindergarten statements (judgement) |
| Which numbers | His examples are 63 and 82; he says nothing about multiples of ten | 21 to 49 and 51 to 99, never a multiple of ten | Our judgement |
| Picture | Ten frames in the 63 and 82 flashes shown to adults, the 82 one framed "later in the year first grade I'd say": "did you know the top row was full?" (80); "if all of them were full" (100). In the range-setting passage he picks circles | Ten ten frames, top row of frames first, empty frames in view; tens colour and ones colour | Partly matches: ten frames from his adult demonstration; his range setting used circles |
| Arrangement | Not shown anywhere in the reference | Two rows of five frames | Our judgement (owner chose the mock-up) |
| Display time | "subitize up to 100 in one second", by the end of K | 3 s, 2 s, 1.5 s, then 1 s, never shorter | Matches on the 1 s; the start and the steps are our judgement |
| Questions | "How many you got?", then "how many more do you need to make? 70?" (as the captions have it) | "How many?" only | Matches on the first; the second is not decided by the owner and is left out |
| Answer | Expanded form ("Is this teaching expanded form?"), fingers | The tens and ones pad | Matches in thinking |
| Blank, numerals, missing stages | Not in the material (he writes an equation for what was seen, for grade 1) | As the teens skill does them | Our judgement, from our own teens skill |

## 7. Sequence

- **Kindergarten**: within 5 and 10, all ways to make 10, teens by the end of the year, subitizing to 100. We match on those (subitizing to 100 since issue #13). He also counts; we don't. Comparing is in Match maker (section 11).
- **Grade 1**: add to 20 with make-ten, subtract across 10, then add and subtract within 100. We match except for subtraction within 100 other than take to ten (built in issue #12), shift a ten (regrouping) and word problems.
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
| More, fewer, how many more | "Are they the same? Or does one have more?" (or fewer), "How many fewer on the top?", "7 is 3 more than 4. 4 is 3 fewer than 7." (Match maker); never "less" |
| "How do you know?" | No explain prompt; the reveal is the self-check |

## 11. Comparing two quantities (Match maker, issue #14)

Checked by the builder against KE (searched for "are they the same", "Quantify", "fewer", "keywords", "50 50", "how do you know"), BW ("both have a five", "one extra", "put another 10 frame"), K `02ww10.pdf` p.5 and G1 `02ww11.pdf` p.5 (both pages viewed); corrected 2026-11-12 after an independent review (owner-delegated decisions).

| Item | What he says or shows | What we do | Verdict |
| --- | --- | --- | --- |
| Both in view | KE "the eight and the nine up there at the same time"; BW "put another 10 frame out" (R48) | Both numbers in one panel all question long | Matches |
| Order of questions | KE "are they the same? ... How are they different? More fewer ... how many more?" (R90) | "Are they the same? Or does one have more?" (or fewer): one tap, the same key or a row; then how many | Matches the order; his first two questions are asked as one |
| Fewer | KE asks "are there fewer squares or circles?"; G1 02ww11 p.5 asks which has fewer and how many fewer; R15 says "fewer" on purpose | Half the questions ask which has fewer and how many fewer; the celebration says both | Matches |
| Matching | K 02ww10 p.5: the child draws a line from each to one below, circles the extras, says how many extra (R51) | The game draws the lines and rings, as help after a wrong first try and in the celebration | Differs: the game draws what his sheet has the child draw. Open decision (a drag-to-match step) |
| The picture | His sheets draw each amount as one row, the rows aligned one over the other (K 02ww10 p.5, G1 02ww11 p.5); the grade 1 sheet marks five with a dashed line | One strip of boxes per number, a gap after five, one strip over the other, box over box (owner's choice, 2026-11-12) | Matches his sheets' rows; departs on purpose from the two-by-five ten frame of R38 to R40 used in every other game, so one-to-one matching is readable |
| Each count first | K 02ww10 p.5 asks "How many apples?", "How many oranges?" first (the grade 1 sheet does not) | Not asked; the frames are read at a glance | Differs from the kindergarten sheet; open decision |
| No 50-50 guess | KE: "I never accept a guess ... how do you know?" (R143) | The row tap is accepted without the child saying how they know; "how many" follows an unequal pair, nothing follows a same pair | Judgement: our answer to it is "how many", not his "how do you know?" |
| "More" not "add" | KE: "not a matter of more means add, fewer means subtract" (R142) | No line or card puts "more" or "fewer" with adding or taking away (a rule-book test over every game) | Matches; applying it to every spoken line is our extension of what he says about word problems |
| Words more, fewer | SC: comparison key words in K and one (R97) | Both, in K and grade 1 | Matches; using them in every comparing question is our extension |
| Stages | Pictures on the sheets; one spoken "what's the difference between eight and seven?" (KE) | Counters only | Open: no clear form for the others |
| Ranges | Sheets: 3 and 5 (K), 3, 5 and 7 (G1); BW 8 and 7; KE 8 and 9 | K within 5 then within 10; G1 within 20; at most 5 apart | Our judgement (owner: K within 10, G1 within 20) |

## Changes that would bring us closer

| # | Change | Size | Conflicts with a standing rule? |
| --- | --- | --- | --- |
| 1 | Draw the second number's bond (6 as 2 and 4) and write the two make-ten steps, at the numerals and missing stages and in the celebration | Medium | No. **Done** (89f5814) |
| 2 | Lead subtraction with take to ten; bring in take from ten and missing part later | Medium | No. **Done** (ce72b1e) |
| 3 | Reword missing-part lines in his words ("The total is 14. One part is 8. What's the other part?") | Small | No. **Done** (89f5814) |
| 4 | Add two-parts-to-total questions in Bond builder before the missing part | Small to medium | No. **Done** (b134f83) |
| 5 | Add "split the first number" and a 5 + 5 view as the deeper make-ten stage | Large | No. **Split the first number done** (issue #10, `g1-add-across-10-other-way`); **five and five done** (issue #18, `g1-add-across-10-five-and-five`) |
| 6 | Add a compare view: which is more, how many more | Large | No. **Done at the counters stage** (Match maker, issue #14); later stages open |
| 7 | Use equal groups more than one celebration line | Small to medium | No |
| 8 | Add a real-cubes step in the grown-up routine when a skill first appears | Small | No |
| 9 | Introduce "part", "total" and "number bond" aloud | Small to medium | No. **Done for "part" and "total"** (89f5814); "number bond" is not said |
| 10 | Add total-first equations (14 = 8 + 6) | Small | No |
| 11 | Subtraction within 100 (R81) and shift a ten, the regrouping of section 6 (R85, R86) | Large | Was yes. **Take to ten within 100 done** (issue #12, branch `feat/12-subtract-within-100`; the ADR 0001 amendment of 2026-11-12 widened the grade 1 cap that far only); the other methods within 100 and shift a ten are not |
| 12 | Subitize past 20 in kindergarten | Medium | Was yes; the ADR 0001 amendment widened the kindergarten cap. **Done** (issue #13, branch `feat/13-quantities-to-100`) |
| 13 | Correct the design doc's claim that flash durations "rest on his practice" | Small | No. **Done** (c67c87b) |
| 14 | If screens of his "Shift left" lessons are supplied (none are, rules Q24), the owner looks at them to settle the two-frame orientation. The lessons themselves need no change: adding across 10 builds their make-ten (section 4) | Small | No |

Not recommended: timing answers, or copying his Start/More/Total box or any worksheet page layout. (The joined bond itself is standard notation, drawn the way he draws it: ADR 0010.)
