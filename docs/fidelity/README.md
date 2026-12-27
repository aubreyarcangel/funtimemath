# Fidelity check: our games against Greg Tang's teaching

Checked 2026-11-11 by an independent reviewer. Corrected the same day where the rule-book writer ([rules.md](../teaching/rules.md)) found it wrong or overstated, and updated for round 1 (each difference fixed is marked with its commit) against everything in `reference/greg-tang/`: five workshop transcripts (read in full) and nine worksheet PDFs (every page viewed). On 2026-11-12 an audit (issue #46) added the twelve stills of four of his online games in `reference/greg-tang/online-games/` (all twelve viewed; sections 11b and 13 to 17 are its dated tables).

Transcript codes: **DT** Downingtown Parent K-2; **BW** Bethlehem Parent K-1; **KE** K-1 Essentials PM; **PD** K-2 Intervention and Enrichment AM; **SC** Manipulatives and Models short clip.

Limits: these are workshops for adults and one week of each puzzle pack. They are not his lesson sequence for children or his lesson tools: the screens of his "Shift left" lessons and of his flash tool were not in the material at this check (rules Q24; since 2026-11-19 they are, next paragraph). Since 2026-11-12 the material also holds twelve stills of four of his online games (section 13): single pictures, so what they show about teaching is the models, the order of steps, what the child is asked, how an answer is entered and the words on screen (a clock's reading and a printed 5-second penalty included), and nothing about how long a picture shows or about speech. The captions are auto-generated and garble some passages.

Since 2026-11-19 his teacher guide (Kindergarten to Grade 2), his teaching tool and his games are in the reference too, recorded in [rules.md](../teaching/rules.md). The rows below are the check of 2026-11-11; where one stated something about him that the new material shows wrong, it is corrected in place and dated. On the same day [ADR 0010](../adr/0010-his-teaching-is-the-reference.md) was amended: a rule may now differ from him where learning-science evidence supports it, and the table at the end also lists the work those rules call for.

## Summary

**Where we match.** Ten frames in horizontal rows, top row first, left to right. Anchor at 5, then 10. "How many" paired with "how many more make 10" (he says starting with the total alone is fine and you "really should be getting to both", R1; we always ask both). Groups, not ones; no scattered counters. One colour for tens and another for ones. Teens as "10 and n". Make-ten by splitting the second number. Predict, then check. Three ways to subtract across 10 (take to ten, take from ten, part and total). The four equation forms of one subtraction picture. Next ten and 56 + 6 / 97 + 7 within 100, which are his own examples. Answers untimed.

**The differences that matter most, ranked.**

1. **No drawn number bond in Make-ten mover.** He says the number bond is the pictorial step. He writes the second number's bond (6 as 2 and 4), circles the ten, then writes two steps: 8 + 2 = 10 and 10 + 4 = 14. We went counters, blank frame, numerals, missing part, and never drew that bond or wrote the two steps. **Fixed in round 1** (commit 89f5814): the bond of the number broken apart and the two steps show with the model after a helped wrong try, with the answer and on the celebration card; subtracting draws its method's bond and steps in its picture. The ten is not circled (R50; see the teaching page).
2. **All three subtraction methods are mixed from the first question.** He calls take-to-ten "the single most important subtraction strategy in first grade" and warns against too many methods too soon. **Fixed in round 1** (commit ce72b1e): take to ten leads; take from ten opens only when take to ten is secure (every support stage through the accuracy gate), and the missing part only when take from ten is.
3. **Make-ten splits the second number only.** His demonstrations do the same, and PD says plainly that grade 1 has three make-ten ways (break the second number, the other direction, and five and five); the captions are garbled only on their order (his guide gives it, 2026-11-19: R69, R72, R73). Ours is a documented choice; "split either number" is listed as a later stage and not built. Not in round 1. **The other direction built** (issue #10, after round 1; see section 4, "The other direction"); five and five built since (issue #18; see section 4, "Five and five").
4. **Our missing-part wording is the phrasing he says to avoid.** He prefers "total six, one part five, what's the other part?" to "five plus what equals six". We said "8 and what make 14?" and "How many and 8 make 14?", and never said "part" or "total" aloud. **Fixed in round 1** (commit 89f5814): every missing part is "The total is 14. One part is 8. What's the other part?", with the total and the parts labelled on screen (R55). "Number bond" is still not said aloud.
5. **Bond builder never asks two parts for the total, and starts with the missing part.** His order puts two parts to the total first (inferred from "result unknown first" and a K worksheet, R105). **Fixed in round 1** (commit b134f83): a join skill in each range comes before the split skill.

**Things he teaches in K-1 that we don't have.** Counting sequences and one more or less. Shift a ten by choosing the bond to subtract with (part B, parked 2026-11-12, section 18; shifting itself, 43 as 40 and 3 then 30 and 13, is built within 50 since 2026-11-12, section 16), which is regrouping and not his "Shift left" lessons (section 6). Subtraction within 100 by any method but take to ten (take from ten and the missing part; take to ten within 100 is built, issue #12), and past 100 (103 − 8). Equal groups beyond one celebration line. Word problems (already our planned strand). Real cubes before the screen.

**He is silent on:** delayed checks, the voice gate, the hub, play breaks and tap pads. Corrected 2026-11-19: his lesson games show a star count, and his guide suggests covering the concrete model (rules Q16); his tool offers a 3-second flash among static, 3, 2, 1 and 1/2 s, 2 s by default, and his grade 1 guide says 2 s (R115, R118); 1 s and 0.5 s for teens by the end of kindergarten, and not half a second at the start of the year, stand (R116).

**Cannot settle from this material.** Whether two ten frames sit stacked or side by side (one workshop says "take two from the bottom and move it up", a lesson title says "shift left"). Ours draws them side by side, and on a phone held upright, with the other wide pictures, stacked (owner, 2026-11-14; [Interpretation 62](../app/62-wide-pictures-stacked-on-a-phone-held-upright.md)): the material is silent on how pictures are arranged or leans towards stacking, so neither breaks a rule of his. His tool screens. His kindergarten sequence. Whether predict-then-check works at age 5. What his online games do over time (a flash, a clock, why numerals vanish): their stills are in section 13, but a still shows no motion. His lesson tools ("Shift left", the flash tool): no screens. (2026-11-19: his kindergarten sequence is settled, R170; his lesson tools and his games' play are now recorded in words, with two pictures of tool screens in his guide, rules Q3, Q24; the two-frame layout is still open, rules Q1.)

## 1. Ten frames

| Item | What he says or shows | What we do | Verdict |
| --- | --- | --- | --- |
| Orientation | Horizontal rows, because children read left to right; say "top" and "bottom", not left and right (SC, PD, DT) | Two horizontal rows of five; no line says left or right | Matches |
| Fill order | Top row first, left to right; anchor at 5 so the child need not count (SC; K worksheets). His Math Limbo stills agree: 9 as five and four, 7 as five and two, 8 as five and three (`math-limbo-2-nine.png`, `math-limbo-3-seven.webp`, `math-limbo-4-eight.png`) | Same | Matches |
| Five frame | Calls each row a "five frame"; K sheets use both a one-row strip of five (02tt10 p.6) and a two-row frame for small numbers (02ww10 p.4) | One-row five frame for 1 to 5, ten frame for 6 to 10 | Matches one of his two forms; choosing one form is our judgement (R41) |
| Anchor at 5 then 10 | Everything at five first, then ten (BW, KE; SC "we anchor it five") | Skills run to 5, then 6 to 10, then more to 10 | Matches |
| "How many" with "how many more" | Starting with the total alone is fine; "you really should be getting to both" (PD) | Every "see" question asks both | Matches the aim |
| Wording | "What goes with eight?", "Add how many to make 10?", "how many more makes 10" | "How many more make 10?"; "What goes with 8 to make 10?" (was "8 needs how many to make 10?", changed in round 1) | Matches |
| Flashing | One of a few tools he'd have every class use daily; teacher sets the display time; 1 s and 0.5 s with teens by end of K; K subitizes to 100 over the year (PD, KE). Added 2026-11-19: his tool offers static, 3, 2, 1 and 1/2 s, 2 s by default (R115) | Display 3 s down to 0.5 s by accuracy (to 1 s for quantities past 20); answers never timed; K sees quantities to 100 (issue #13, below) | Matches on principle. Partly matches on the range since issue #13 (section 6b). The 3 s start is one of his tool's choices (R118, corrected 2026-11-19). Our design doc says durations "rest on his practice", which overstates it |
| Counting | Fine at the start, then think in groups; counting "10, 11, 12" for 10 and 2 misses the K standard | Structured frames, short flash | Matches |
| Comparing | "You only build number sense by comparing"; keep 8 and 9 up together (KE, BW) | Flash frame shows one quantity at a time; Match maker (issue #14) shows two, box over box (section 11) | Matches in Match maker |

## 2. Teen numbers

| Item | What he says or shows | What we do | Verdict |
| --- | --- | --- | --- |
| Wording | "A 10 and a 2 is called 12" (DT, BW, PD) | "A 10 and a 4 is called 14", "What's a 10 and a 4 called?" (was "10 and 4 make 14", changed in round 1) | Matches |
| Colour of the ten | Same colour for tens, another for ones (PD, BW); only PD says a multicoloured ten is "not unitizing" | Full ten purple, ones teal, everywhere | Matches |
| Two frames | "Take two from the bottom and move it up" (BW) but lesson title "Shift left" (PD); a grade 1 card stacks them. 2026-11-19: his tool's lessons are now recorded in words: side by side for the make-ten move, stacked for teens (rules Q1, Q24) | Ten on the left, ones on the right; on a phone held upright only, the ten on top and the ones under it (owner, 2026-11-14, issue #102 decision 3; [Interpretation 62](../app/62-wide-pictures-stacked-on-a-phone-held-upright.md)) | Cannot tell; his material points both ways (rules Q1, conflicts table), so either breaks no rule of his |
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
| Which number breaks | Demonstrations break the second: 8 + 7, 8 + 6, 7 + 4, 9 + 6, 37 + 8, 56 + 6, 97 + 7. PD says plainly there are three make-ten ways in grade 1 (also breaking the first number, and 5 + 5); the captions are garbled only on their order (his guide gives it, 2026-11-19: R69, R72, R73) | Second number first; since issue #10 also the first number, and since issue #18 five and five, each its own later skill (next rows) | Matches his demonstrations; since issue #18 all three of his grade 1 ways. Documented |
| The other direction | **His design** (PD, **auto-captions**): for 9 + 6 he sets "move one to the nine" against "move four to the six", says the child who "always moves to the bigger number" is stuck "when the numbers get bigger", that "we wanna go the other direction", and shows "move those four down here ... breaking the nine apart into a five and a four and there's your 10". The captions are garbled in places, so which number breaks is a reading of them; nothing in the material contradicts it | `g1-add-across-10-other-way`: the first number broken and a part moved to fill the second's ten, with the first way's stages, help, work and wording ("What goes with 6 to make 10?", the 9 as 4 and 5, 6 + 4 = 10, 10 + 5 = 15). **Owner decisions** (2026-11-11): the direction, on the captions' reading; it opens once the first way's four support stages pass the accuracy gate. **Owner decisions** too (2026-11-11): the part moved is at most 5 (26 facts); one way per question, review may mix the ways; it is the last of the game's skills, so the focus once open. **Our judgement**: no doubles; the missing stage asks the first number; the 9 in a place on the left and the 6 on a ten frame on the right, side by side (his 6 is on a second frame below, "down here"); the order of his three ways (Q6; since 2026-11-19 his guide gives the same order, R72, R73) | Matches on the move and its reason, as far as captions can show. The direction rests on auto-captions; the gating, order and picture are ours |
| Five and five | **His design** (PD, **auto-captions**): the "third strategy in my grade one curriculum", for when "you're too lazy to move anything": "Do you see a 10? Where's the 10?", "there's a five and there's a five", the nine as "five and a four and the six as a five and a one"; it needs "an extra number bond" and "an extra equation", taught because two-digit sums come next. No page or screen shows its layout (2026-11-19: his tool's lesson is recorded in words, two ten frames side by side with each full top row outlined, OT G1 L44) | `g1-add-across-10-five-and-five`: both numbers on ten frames, nothing moves, the top rows turn the tens colour; "The top rows make 10. How many are in the bottom rows?", then "What's a 10 and a 5 called?"; the work is the two bonds beside 5 + 5 = 10, 4 + 1 = 5, 10 + 5 = 15. **Owner decisions**: two bonds beside the steps (2026-11-11); layout B, the bonds side by side; telling the child where the ten is instead of asking "Where's the 10?" (a pad cannot point; a difference from his question); listed last; the missing stage asks the second number (2026-11-12). **Our judgement**: the steps' form, both numbers 6 to 9 (16 facts), the two frames side by side | Matches on the idea, the two bonds and the reason, as far as captions can show; the question asked and the layout are ours |
| The move | Counters that will move are highlighted, then fill the frame, then add the rest | Child says how many fill the ten; the group lifts and settles; then "10 and 4" | Matches on moving one group. Ours puts the second number in a plain place, not a second frame; documented |
| Bond under the number | Written: 6 as 2 and 4; circle the ten | Since round 1 the bond of 6 as 2 and 4 beside the steps (not under the 6), with the model and on the celebration card; the ten is not circled | Matches the bond; differs on its place and the circle (teaching page) |
| Equations | Two steps: 8 + 2 = 10, then 10 + 5 = 15 | Since round 1 both steps are written and said in order in the celebration, and written with the model after a helped wrong try | Matches |
| Two-part question | "What goes with 8?", move, then "10 and n"; "we always predict, then we do it" | Same order, predict first | Matches |
| His "Shift left" lessons | Two grade 1 lessons in his "add to 20" unit, "Shift left with 10 frames" and then "Shift left with a number bond", known only from what he says while clicking through them. The first: "What goes with eight?", a prompt to add how many to make 10, the ten fills, then the rest: "10 plus one, it's called 11". The second: "What goes with seven to make 10?", circle the ten, write the equation. Source: PD near "Shift left with 10 frames" (**full text read**; the second title is garbled in the captions, but he names the two lessons "10 frames, number bonds") | Adding across 10 (`g1-add-across-10`): the same make-ten in the same order. Nothing new to build for these two lessons; ours breaks the second number only, which differs from his fuller grade 1 set (section 4, "Which number breaks") | Matches on the make-ten and its order; the ten is not circled (row "Bond under the number"). That these lessons are the make-ten was **inferred** from his narration; since 2026-11-19 his guide says so ("the first make-10 strategy is called the shift left strategy", R69), and his tool's lesson is recorded in words with one picture of its screen (rules Q24, R165) |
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
| Predicting | "Show me" how you'd take it, then check. His Ten Frame Mania tutorial shows the child showing a number by touching cells of an empty ten frame (`ten-frame-mania-tutorial.png`; one still, R163) | The app makes the moves; the child says what is left | Differs; documented (the child moving the group is "not built yet", rules R33, R34) |

## 6. Within 100

| Item | What he says or shows | What we do | Verdict |
| --- | --- | --- | --- |
| Next ten | "56 plus... what do you hope I put up? Four"; 37 + 8; 97 + 7 | Next ten; add across the next ten | Matches |
| Subtraction within 100 | 25 − 6, 52 − 5, 84 − 9, 103 − 8 | Take to ten within 100, 21 to 99 (issue #12, branch `feat/12-subtract-within-100`): the ones first, then the rest from a ten. Take from ten and the missing part within 100 are later tickets; 103 − 8 is past the cap (owner decision) | Matches for take to ten, to 99; differs for the rest |
| Shift a ten | Regrouping: break a number into tens and ones, then move one ten to the ones, 43 as 40 and 3, then 30 and 13 (R19, R85; his lessons "Shift within 50" and "Shift 10 pro"). To subtract when the ones are too few, 73 is 70 and 3 or 60 and 13 (R86). A grade 1 skill (R101), his "second most important tool" after subitizing (R87). Source: DT, PD (**full text read**); the rules are **plain** | Since 2026-11-12 (issue #11 part A) the move is built within 50 in Make-ten mover; choosing the bond to subtract with (R86) is parked, owner decision 2026-11-12 (section 18) | Matches for the move; differs for its use in subtracting, recorded as part B, parked |
| Tens | One colour for tens, another for ones | Small purple ten frames and a working frame | Matches on colour; small frames are ours |
| Answering | Expanded form first (30 and 1) | Tens row and ones row; "90 and 4" | Matches in thinking |

**Two things called "shift".** He uses the word for two skills. "Shift left" (section 4) is the make-ten within 20, which adding across 10 builds. Shift a ten (above) is regrouping, which nothing built at this check; since 2026-11-12 (issue #11 part A) the move is built within 50 in Make-ten mover, and choosing the bond to subtract with (R86, part B) is parked (section 18). That these are two separate skills, linked only by his use of the word "shift", is an inference: he uses the word broadly (PD: "Shifting. So shifting is everything"), and the rule book gives no statement of his that separates them. Reading "Shift left" as the make-ten was also an inference, from what he says while demonstrating; since 2026-11-19 his guide confirms it (R69), and his tool's lessons are recorded in words (rules Q24).

## 6b. Quantities to 100 in kindergarten (issue #13)

Source: one transcript, PD. Its captions are **auto-generated** and garbled in places; the quotes are the captions' words. The ranges come from a custom range setting in his subitizing tool ("where at the C level, what do you notice is the range of numbers 20 to 50? Say it was later in the year ... would've set it to 50 to a hundred"); that passage names no grade, and in it he picks circles, not ten frames. The ten frames and the full top row come from flashes of 63 and 82 shown to the adults in the room. The 82 flash, and "did you know the top row was full?" said of it, come after "It is now later in the year first grade I'd say, can you write me an equation?", so that flash is framed as grade 1 later in the year, not kindergarten. Kindergarten rests on two other passages: "we subitize in K up to 100" and "if that feels like a stretch for K to subitize up to 100 in one second ... you can certainly do it by the end of K". In the same transcript he lists subitizing lessons and says "This is all in grade one and we subitize starting in K." It leaves unclear which grade's lessons hold the 20 to 50 and 50 to 100 ranges, and whether the range setting he shows is a kindergarten one. Details and each stage's support: [the teaching page](../teaching/flash-frame.md#quantities-to-100-issue-13).

| Item | His design (PD) | What we do | Verdict |
| --- | --- | --- | --- |
| Range and order | His tool's range setting: "the range of numbers 20 to 50", "later in the year ... 50 to a hundred" (grade not stated); separately, "we subitize in K up to 100", "gradually" | `k-see-21-to-50`, then `k-see-51-to-100`, in kindergarten | Partly matches: the ranges are taken from his tool's setting, whose grade is not stated; placing them in kindergarten is our reading of his kindergarten statements (judgement) |
| Which numbers | His examples are 63 and 82; he says nothing about multiples of ten | 21 to 49 and 51 to 99, never a multiple of ten | Our judgement |
| Picture | Ten frames in the 63 and 82 flashes shown to adults, the 82 one framed "later in the year first grade I'd say": "did you know the top row was full?" (80); "if all of them were full" (100). In the range-setting passage he picks circles | Ten ten frames, top row of frames first, empty frames in view; tens colour and ones colour | Partly matches: ten frames from his adult demonstration; his range setting used circles |
| Arrangement | Not shown in PD. Since 2026-11-19 (rules Q24): his tool's screen for 42 is five upright ten frames in one row (TG G1 U8 image01); his expanded-form lesson lays 91 out as upright frames in rows of five (OT G1 L95) | Two rows of five frames; on a phone held upright only, five rows of two frames filled a column at a time, so the left column is the first 50 (owner, 2026-11-14, issue #102 decision 4; [Interpretation 62](../app/62-wide-pictures-stacked-on-a-phone-held-upright.md)) | Our judgement (owner chose the mock-up, and the phone's) |
| Display time | "subitize up to 100 in one second", by the end of K | 3 s, 2 s, 1.5 s, then 1 s, never shorter | Matches on the 1 s; the start and the steps are our judgement |
| Questions | "How many you got?", then "how many more do you need to make? 70?" (as the captions have it) | "How many?" only | Matches on the first; the second is not decided by the owner and is left out |
| Answer | Expanded form ("Is this teaching expanded form?"), fingers | The tens and ones pad | Matches in thinking |
| Blank, numerals, missing stages | Not in the material (he writes an equation for what was seen, for grade 1) | As the teens skill does them | Our judgement, from our own teens skill |

## 7. Sequence

- **Kindergarten**: within 5 and 10, all ways to make 10, teens by the end of the year, subitizing to 100. We match on those (subitizing to 100 since issue #13). He also counts; we don't. Comparing is in Match maker (section 11).
- **Grade 1**: add to 20 with make-ten, subtract across 10, then add and subtract within 100. We match except for subtraction within 100 other than take to ten (built in issue #12), shift a ten (regrouping) and word problems (story problems within 20 built since, 2026-12-21, section 21).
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
| More, fewer, how many more | "Are they the same? Or does one have more?" (or fewer), "How many fewer on the top?", "7 is 3 more than 4. 4 is 3 fewer than 7." (Match maker); no line says "less" (tested), which R15 as decided on 2026-11-19 allows with numbers and not for counted things (change 21) |
| "How do you know?" | No explain prompt; the reveal is the self-check |

## 11. Comparing two quantities (Match maker, issue #14)

Checked by the builder against KE (searched for "are they the same", "Quantify", "fewer", "keywords", "50 50", "how do you know"), BW ("both have a five", "one extra", "put another 10 frame"), K `02ww10.pdf` p.5 and G1 `02ww11.pdf` p.5 (both pages viewed); corrected 2026-11-12 after an independent review (owner-delegated decisions).

| Item | What he says or shows | What we do | Verdict |
| --- | --- | --- | --- |
| Both in view | KE "the eight and the nine up there at the same time"; BW "put another 10 frame out" (R48) | Both numbers in one panel all question long | Matches |
| Order of questions | KE "are they the same? ... How are they different? More fewer ... how many more?" (R90) | "Are they the same? Or does one have more?" (or fewer): one tap, the same key or a row; then how many | Matches the order; his first two questions are asked as one |
| Fewer | KE asks "are there fewer squares or circles?"; G1 02ww11 p.5 asks which has fewer and how many fewer; R15 says "fewer" on purpose | Half the questions ask which has fewer and how many fewer; the celebration says both | Matches |
| Matching | K 02ww10 p.5: the child draws a line from each to one below, circles the extras, says how many extra (R51) | The game draws the lines and rings, as help after a wrong first try and in the celebration | Differs: the game draws what his sheet has the child draw. Open decision (a drag-to-match step) |
| The picture | His sheets draw each amount as one row, the rows aligned one over the other (K 02ww10 p.5, G1 02ww11 p.5); the grade 1 sheet marks five with a dashed line | One strip of boxes per number in one unbroken board, five marked inside it by a little space and a light dashed divider, one strip over the other, box over box (owner's choices, 2026-11-12: option B, then option D with the shorter line; `match-maker.md`) | Matches his sheets' rows; departs on purpose from the two-by-five ten frame of R38 to R40 used in every other game, so one-to-one matching is readable |
| Each count first | K 02ww10 p.5 asks "How many apples?", "How many oranges?" first (the grade 1 sheet does not) | Not asked; the frames are read at a glance | Differs from the kindergarten sheet; open decision. KE asks the counts first too (section 11b) |
| No 50-50 guess | KE: "I never accept a guess ... how do you know?" (R143) | The row tap is accepted without the child saying how they know; "how many" follows an unequal pair, nothing follows a same pair | Judgement: our answer to it is "how many", not his "how do you know?" |
| "More" not "add" | KE: "not a matter of more means add, fewer means subtract" (R142) | No line or card puts "more" or "fewer" with adding or taking away (a rule-book test over every game) | Matches; applying it to every spoken line is our extension of what he says about word problems |
| Words more, fewer | SC: comparison key words in K and one (R97) | Both, in K and grade 1 | Matches; using them in every comparing question is our extension |
| Stages | Pictures on the sheets; one spoken "what's the difference between eight and seven?" (KE) | Counters only | Open: no clear form for the others |
| Ranges | Sheets: 3 and 5 (K), 3, 5 and 7 (G1); BW 8 and 7; KE 8 and 9 | K within 5 then within 10; G1 within 20; at most 5 apart | Our judgement (owner: K within 10, G1 within 20) |

## 11b. Match maker, rechecked against his material (2026-11-12)

Rechecked by an independent audit (issue #46), reading the transcripts and viewing K `02ww10.pdf` p.5, G1 `02ww11.pdf` p.5 and the stills in `online-games/`. Section 11 above was the builder's check; this table is the audit's, and where it differs the audit stands. Captions are auto-generated.

| Item | What he says or shows | What we do (from the code) | Verdict |
| --- | --- | --- | --- |
| Both in view | KE: "You only build number sense by comparing things. So I want those, the eight and the nine up there at the same time." BW: "Would it be better if you could literally compare the eight and the seven side by side? … What if I just put another 10 frame out here?" | Both numbers in one panel, one strip over the other, all question long (`src/pictures/compare.ts`) | Matches |
| The model | BW: two ten frames, "Do they both have a five? Is three more than two? … there's one extra". KE: a picture graph, "if this was full, this column, how many would there be? How many are missing?". K `02ww10.pdf` p.5 (viewed): 3 apples over 5 oranges, rows aligned, a dotted line already drawn from the first apple to the first orange. G1 `02ww11.pdf` p.5 (viewed): rows of 5, 7 and 3, a dashed line after the fifth column and another at the right edge (what the second one marks is not clear) | One strip of 5, 10 or 20 boxes per number in one board, five marked inside it; in a strip of 20, ten by more space and one dashed line down through both strips (`layoutCompare`, `renderCompare`) | Differs, recorded as a decision (owner, 2026-11-12, resting on the sheets; section 11). His stated model in BW is the two-row ten frame |
| Order of questions | KE: "are they the same? No, what's my next question? If they're not the same, then what? How are they different? More fewer. … How many more?" | `LINES.compareAsk`: "Are they the same? Or does one have more?", then "How many more on the bottom?" (`src/voice/catalogue.ts`) | Matches the order; the first two questions are one question (recorded) |
| Counts first | KE, a picture-graph page: "now it says how many hexagons, how many squares, how many circles? … Are there more hexagons or more squares? … Are there fewer squares or circles?" then "Quantify the difference". K `02ww10.pdf` p.5 questions 1 and 2 ask the counts; G1 `02ww11.pdf` p.5 does not | Not asked | Differs, recorded as open. Section 11 and the teaching page said only the kindergarten sheet asks this; KE says it too |
| Fewer | KE: "how many more apples did Greg pick? Or … how many fewer apples did Tammy pick?"; "Nobody uses the word fewer". G1 `02ww11.pdf` p.5 questions 3 and 4 ask fewer and how many fewer | Half the questions ask "fewer"; the celebration says both | Matches |
| "less" | KE: "three is less than five, three apples are fewer than five apples". Both sheets are titled "MORE or LESS" | No line says "less" (tested); his sheet title is noted in the originality record | Matches KE for things counted. He also uses "less" with numbers, which R15 as decided on 2026-11-19 allows, keeping "fewer" for things that can be counted; the test is stricter than the rule (change 21) |
| Matching and extras | K `02ww10.pdf` p.5: "Draw a line from each apple to an orange. Circle the extra oranges. How many extra oranges?" | The game draws the lines and rings, as help and in the celebration; the question says "more", never "extra" | Differs, recorded for who draws; the word "extra" (R15) was not recorded and is now an open decision (`match-maker.md`) |
| Which row | He does not name a row | "on the top", "on the bottom" (R16) | Judgement, recorded |
| "more" is not "add" | KE: "keywords are key, but it's not a matter of more means add fewer means subtract" | A test over every spoken line (`src/games/spoken.test.ts`) | Matches |
| Same pairs | KE asks "are they the same?"; his two sheets show only unequal pairs | About one in five pairs is the same | Judgement, recorded |
| Stages | One spoken "What's the difference between eight and seven?" (KE) | Counters only | Recorded |

## 12. Coverage map of the rule book (2026-11-12)

Each rule of [rules.md](../teaching/rules.md) (R1 to R164; R165 to R180, added to the book on 2026-11-19, classed at the merge of that day from the teaching pages and the work rows at the end of this record, not by a new audit of `src/`), classed by how the shipped app is held to it, from an audit of `src/` (issue #46), corrected after an independent review the same day. The classes:

- **enforced**: an automated test would fail if the app broke the rule. The test file is named, and that file names the rule number next to the assertion that protects it (`src/rulebook.test.ts` checks the mention). "Proved" means the code or data was broken to break that rule, only that test file was run (`npx vitest run <file>`), it went red, and the file was restored. A rule is marked yes only when a mutation broke that rule itself, not a neighbour in the same row.
- **review**: covered by the fidelity record or a teaching page (named), no test. Includes rules whose only test is indirect.
- **not built**: the rule is about something the app does not have yet; the page that records it is named.
- **being closed**: the app differs from the rule, the owner agreed on 2026-11-12 to change it, and the issue is named. It stays here until the issue is built.
- **not applicable**: not the app's business (paper, a teacher's mood, a fact about his own games), or a rule that does not say what the app should do on K-1 screens.
- **gap**: applies to something shipped, and neither a test nor a document covers it, or the app differs and nothing records it. None were left on 2026-11-12: the gaps the audit found (R49, R126, R131) are recorded in [make-ten-mover.md](../teaching/make-ten-mover.md) as decisions of 2026-11-12. Four rules added on 2026-11-19 are gaps, for the owner: R166, R169, R175 and R176 describe his teaching where the shipped games do otherwise, and no teaching page records the rule yet. Two are recorded in part only: [flash-frame.md](../teaching/flash-frame.md) records his upright frames for 42 and 91 beside our two rows of horizontal frames (R175, its "Two rows of five frames" row), and [make-ten-mover.md](../teaching/make-ten-mover.md) records his ten discs in one shifting lesson (R176, OT G1 L102); neither records the rule itself.

Counts: enforced 98, review 35, not built 16, being closed 0, not applicable 27, gap 4. Proved by mutation: 38 rules of the 98 enforced. The other 60 enforced rules rest on reading the assertions in the named file, some on its title and main assertions only; read them as probable. `src/rulebook.test.ts` checks that every rule has exactly one row, that the counts and the proved number add up to the rows, that every named test file exists and names its rule, and that every rule number a test cites is in the book.

On 2026-11-19 R10, R12, R15, R16, R20, R54, R117, R118 and R135 were decided anew ([rules.md](../teaching/rules.md)). Their rows below are as the audit left them. Where the app does not yet do what a decided rule asks, the work is a row in "Changes that would bring us closer" (15 to 24). Two tests hold a rule as it read before: `src/games/spoken.test.ts` forbids naming the from 10 and missing part ways, which R12 now asks for (change 17), and bans "less" and "left" or "right" outright, stricter than R15 and R16 (changes 21, 22). On 2026-11-20 four points those decisions had left to the owner were decided (R10, R20, R117 with R177, R135; changes 15, 16, 18, 23, 24), and later that day two more: the spoken equal sign follows him, replacing the narrower wording first accepted (R20, change 15), and subtracting by taking to ten asks the same three questions as adding (R76, change 23); no class below changed, since the app is as it was.

| Rule | Class | Where | Proved |
| --- | --- | --- | --- |
| R1 | enforced | `src/games/spoken.test.ts` |  |
| R2 | enforced | `src/games/spoken.test.ts` | yes |
| R3 | enforced | `src/games/spoken.test.ts` |  |
| R4 | review | fidelity section 10 (vocabulary): "think 10" is answered by "What goes with 8 to make 10?" |  |
| R5 | enforced | `src/games/spoken.test.ts`, `src/games/many-ways/present.test.ts` | yes |
| R6 to R7 | enforced | `src/games/spoken.test.ts`, `src/games/many-ways/present.test.ts` |  |
| R8 | enforced | `src/games/spoken.test.ts`, `src/games/steady-scale/present.test.ts`, `src/games/many-ways/present.test.ts` | yes |
| R9 | enforced | `src/games/spoken.test.ts` |  |
| R10 | enforced | `src/games/spoken.test.ts`, `src/games/make-ten-mover/present.test.ts` | yes |
| R11 | enforced | `src/games/spoken.test.ts` |  |
| R12 | enforced | `src/games/spoken.test.ts` | yes |
| R13 to R14 | enforced | `src/games/spoken.test.ts` |  |
| R15 | enforced | `src/games/spoken.test.ts`, `src/engine/compare.test.ts` |  |
| R16 | enforced | `src/games/spoken.test.ts`, `src/games/steady-scale/present.test.ts`, `src/games/many-ways/present.test.ts` |  |
| R17 to R18 | not built | flash-frame.md, bond-builder.md, make-ten-mover.md "Not built yet" lists ("Show me", "How do you know?") |  |
| R19 | enforced | `src/games/make-ten-mover/shift.test.ts`; the bonds asked, never shown first: `src/games/make-ten-mover/shift-hidden.test.ts`, `src/games/make-ten-mover/shift-masked.test.ts` | yes |
| R20 | enforced | `src/games/make-ten-mover/shift.test.ts`, `src/games/steady-scale/present.test.ts` |  |
| R21 to R23 | enforced | `src/games/spoken.test.ts` |  |
| R24 | enforced | `src/engine/gate.test.ts` |  |
| R25 | enforced | `src/games/bond-builder/view.test.ts` |  |
| R26 | enforced | `src/engine/items.test.ts` |  |
| R27 | review | make-ten-mover.md, Following his teaching: the work shows with the model, not while a question is first asked (agreed difference) |  |
| R28 | review | make-ten-mover.md, Following his teaching: the same agreed difference |  |
| R29 | review | teaching README (stages); the accuracy gate lets a strong child through quickly |  |
| R30 | enforced | `src/engine/gate.test.ts` |  |
| R31 | review | teaching README (stages) |  |
| R32 | review | fidelity section 4 (real objects first: differs, partly bridged by the off-screen prompt) |  |
| R33 | not built | make-ten-mover.md "Not built yet": the child moving the group (his Ten Frame Mania tutorial shows the child touching frame cells, rules R163) |  |
| R34 | enforced | `src/pictures/split.test.ts`, `src/pictures/make-ten-render.test.ts` |  |
| R35 | enforced | `src/games/flash-frame/present.test.ts` |  |
| R36 | enforced | `src/games/make-ten-mover/present.test.ts` |  |
| R37 | review | teaching README (stages: numerals, then a missing part) |  |
| R38 to R40 | enforced | `src/pictures/layout.test.ts` | yes |
| R41 | enforced | `src/pictures/layout.test.ts` |  |
| R42 | not applicable | about drawing on paper; counters on screen are circles, held by R130 |  |
| R43 | enforced | `src/pictures/layout.test.ts` |  |
| R44 | enforced | `src/pictures/make-ten-render.test.ts` |  |
| R45 | enforced | `src/pictures/render.test.ts` |  |
| R46 | enforced | `src/pictures/layout.test.ts`, `src/pictures/frames-to-100.test.ts` | yes |
| R47 | enforced | `src/pictures/layout.test.ts` |  |
| R48 | enforced | `src/games/match-maker/present.test.ts` |  |
| R49 | enforced | `src/games/make-ten-mover/highlight.test.ts` | yes |
| R50 | review | make-ten-mover.md: the ten is not circled, it turns the tens colour (owner agreed) |  |
| R51 | enforced | `src/pictures/compare.test.ts` |  |
| R52 | enforced | `src/pictures/bond.test.ts` |  |
| R53 | enforced | `src/pictures/bond.test.ts` | yes |
| R54 | review | bond-builder.md: one bond symbol, the same in every game (one drawing function; no test asserts "one") |  |
| R55 | enforced | `src/pictures/bond.test.ts` |  |
| R56 | enforced | `src/games/make-ten-mover/present.test.ts` |  |
| R57 | enforced | `src/pictures/rulebook.test.ts`, `src/games/make-ten-mover/rulebook.test.ts` | yes |
| R58 | enforced | `src/games/make-ten-mover/present.test.ts` | yes |
| R59 | enforced | `src/games/make-ten-mover/subtract.test.ts` |  |
| R60 to R62 | not built | bond-builder.md "Not built yet"; fidelity "Changes that would bring us closer" 10 |  |
| R63 | enforced | `src/pictures/layout.test.ts` |  |
| R64 | enforced | `src/engine/compare.test.ts` |  |
| R65 | review | flash-frame.md, Following his teaching |  |
| R66 | enforced | `src/engine/rulebook.test.ts` | yes |
| R67 | not built | bond-builder.md "Not built yet"; fidelity "Changes that would bring us closer" 10 |  |
| R68 | enforced | `src/engine/joins.test.ts` | yes |
| R69 | enforced | `src/engine/items.test.ts` |  |
| R70 | enforced | `src/games/make-ten-mover/present.test.ts` |  |
| R71 | review | make-ten-mover.md: "What do you hope I add?" is not asked (agreed difference) |  |
| R72 | enforced | `src/engine/other-way.test.ts` |  |
| R73 | enforced | `src/engine/five-and-five.test.ts` | yes |
| R74 | review | make-ten-mover.md: one way at a time |  |
| R75 | enforced | `src/games/spoken.test.ts` |  |
| R76 | enforced | `src/engine/methods.test.ts` |  |
| R77 | enforced | `src/pictures/take-across-ten.test.ts`, `src/pictures/take-within-100.test.ts` |  |
| R78 to R79 | enforced | `src/engine/methods.test.ts` |  |
| R80 | not built | no enrichment strategies are built |  |
| R81 | enforced | `src/engine/subtract-within-100.test.ts` |  |
| R82 to R83 | enforced | `src/engine/methods.test.ts` | yes |
| R84 | not applicable | a principle for choosing a method; nothing to check in the app |  |
| R85 | enforced | `src/games/make-ten-mover/shift.test.ts`, `src/engine/shift.test.ts` | yes |
| R86 | not built | parked by the owner, 2026-11-12: choosing the bond to subtract with (issue #11 part B), make-ten-mover.md |  |
| R87 | review | make-ten-mover.md, Following his teaching (shift a ten) |  |
| R88 | review | flash-frame.md: no fingers prompt past 20 (recorded) |  |
| R89 | enforced | `src/games/spoken.test.ts` |  |
| R90 | enforced | `src/games/match-maker/present.test.ts`, `src/voice/catalogue.test.ts` | yes |
| R91 | not built | fidelity "Things he teaches in K-1 that we don't have" |  |
| R92 | enforced | `src/engine/compare.test.ts` |  |
| R93 to R94 | enforced | `src/engine/rulebook.test.ts` | yes |
| R95 | enforced | `src/engine/quantities.test.ts` |  |
| R96 | not built | fidelity "Things he teaches in K-1 that we don't have" |  |
| R97 | enforced | `src/games/match-maker/present.test.ts` |  |
| R98 | review | fidelity section 7 (sequence): grade 1 adds within 20 with make ten and subtracts across 10 |  |
| R99 | enforced | `src/engine/rulebook.test.ts` | yes |
| R100 | enforced | `src/engine/subtract-within-100.test.ts` |  |
| R101 | enforced | `src/engine/shift.test.ts` |  |
| R102 | not built | fidelity "Things he teaches in K-1 that we don't have" |  |
| R103 | enforced | `src/engine/joins.test.ts` | yes |
| R104 | review | bond-builder.md (R103, R105): the order of unknowns is held for bonds only, not for equations |  |
| R105 | enforced | `src/engine/joins.test.ts` | yes |
| R106 | review | teaching README: "Depth, not bigger numbers" |  |
| R107 to R109 | enforced | `src/engine/rulebook.test.ts` | yes |
| R110 | review | plan.test.ts places a grade 1 child in the kindergarten skills; the rule is the teaching page's (fidelity section 7) |  |
| R111 to R112 | not applicable | the app has no counting mechanic; it never asks a child to count |  |
| R113 | enforced | `src/games/spoken.test.ts` |  |
| R114 | not built | fidelity "Things he teaches in K-1 that we don't have" |  |
| R115 | review | flash-frame.md: the engine sets the display time by accuracy (R116 and R118 are held by tests) |  |
| R116 | enforced | `src/engine/quantities.test.ts`, `src/engine/rulebook.test.ts` | yes |
| R117 | enforced | `src/games/flash-frame/present.test.ts` |  |
| R118 | enforced | `src/engine/rulebook.test.ts` | yes |
| R119 | enforced | `src/engine/gate.test.ts`, `src/app/app.flow.test.ts` |  |
| R120 | enforced | `src/engine/gate.test.ts`, `src/app/app.flow.test.ts` | yes |
| R121 | not applicable | a policy about drills |  |
| R122 | not built | fidelity "Things he teaches in K-1 that we don't have" |  |
| R123 | review | fidelity section 10: the reveal is the self-check |  |
| R124 | review | catalogue.test.ts never says "wrong" or "no" (R22); the rest of the rule is a design aim (teaching README) |  |
| R125 | not applicable | a process for the authors, needing play data (none yet) |  |
| R126 | not applicable | about teaching the usual wrong answer for multiple-choice tests in the upper grades; applying it to K-1 screens would be our extension; the owner decided on 2026-11-12 not to build it and not to keep what a child tapped on a wrong answer (issue #50, closed; make-ten-mover.md) |  |
| R127 | review | flash-frame.md, bond-builder.md, make-ten-mover.md: "Were you right?" is not asked (owner agreed) |  |
| R128 to R129 | not applicable | about a teacher's praise and mood |  |
| R130 | enforced | `src/pictures/rulebook.test.ts` | yes |
| R131 | enforced | `src/games/make-ten-mover/highlight.test.ts` | yes |
| R132 | review | fidelity section 8 (counting by ones: no) |  |
| R133 | enforced | `src/pictures/layout.test.ts` |  |
| R134 | enforced | `src/engine/gate.test.ts` |  |
| R135 | review | make-ten-mover.md: one way at a time; no screen lets a child choose a method; fidelity "Changes that would bring us closer" 18 |  |
| R136 | enforced | `src/engine/joins.test.ts` |  |
| R137 | enforced | `src/engine/joins.test.ts` | yes |
| R138 | enforced | `src/pictures/layout.test.ts`, `src/pictures/frames-to-100.test.ts` | yes |
| R139 to R140 | enforced | `src/games/spoken.test.ts` |  |
| R141 | enforced | `src/engine/joins.test.ts` |  |
| R142 | enforced | `src/games/spoken.test.ts` |  |
| R143 | review | match-maker.md: the row tap is accepted; "how many" follows (judgement) |  |
| R144 | enforced | `src/engine/gate.test.ts`, `src/app/app.flow.test.ts` |  |
| R145 | review | teaching README (stages); gate.test.ts lets a stage open when the one before passes, which does not itself prove the child leaves the concrete model |  |
| R146 | review | teaching README: "Depth, not bigger numbers" |  |
| R147 | enforced | `src/pictures/bond.test.ts` | yes |
| R148 | not applicable | about how a teacher teaches signs; no spoken line does it (R142) |  |
| R149 | enforced | `src/pictures/rulebook.test.ts`, `src/games/make-ten-mover/rulebook.test.ts` | yes |
| R150 to R164 | not applicable | a fact about his online games (rules.md section 9), not a rule for ours |  |
| R165 | not built | make-ten-mover.md "Not built yet" (the steps worded as his prompts); fidelity "Changes that would bring us closer" 23 |  |
| R166 | gap | no game says a teen or a two-digit number as "1 ten 7"; not recorded on a teaching page |  |
| R167 | review | teaching README (stages): the same question at each stage, the picture fading |  |
| R168 | review | fidelity section 4 ("The move": the first number on a frame, the second in a plain place, not on a second frame; documented) |  |
| R169 | gap | make-ten-mover.md, Following his teaching, holds the order of the three ways across 10; his first way, the place value strategy without regrouping, is not built and not recorded as a difference |  |
| R170 | review | fidelity section 7 (sequence) |  |
| R171 | review | fidelity section 2 ("Two frames": ours side by side, his tool stacked; rules Q1 narrowed 2026-11-19, a stated rule still open); g1-see-to-20 asks "How many?", then "How many more make 20?" |  |
| R172 to R173 | not applicable | a fact about his lesson software (rules.md section 6), not a rule for ours; ours is R117 and R177 |  |
| R174 | review | make-ten-mover.md and fidelity section 14: five and five asks both numbers 6 to 9 |  |
| R175 to R176 | gap | within 100 the tens are small horizontal ten frames; his upright frame as a rule for place value, and his frames, blocks, discs sequence, are not recorded on a teaching page (in part only: flash-frame.md records his upright frames for 42 and 91, make-ten-mover.md his ten discs in OT G1 L102) |  |
| R177 | review | fidelity "Changes that would bring us closer" 24; each teaching page (practice and warm-up show the model; checks and placement do not) |  |
| R178 | review | AGENTS.md hard constraints; fidelity section 8 (timed pressure: no); R119 and R120 are held by tests |  |
| R179 | review | fidelity "Changes that would bring us closer" 20 (nothing to build today) |  |
| R180 | not built | flash-frame.md "Not built yet"; fidelity "Changes that would bring us closer" 19 |  |

## 13. What the four games' screens show about teaching (2026-11-12)

`reference/greg-tang/online-games/` holds twelve stills of four of his online games: Breakapart (four), Math Limbo (four), Numskill (three) and the Ten Frame Mania tutorial (one). All twelve were viewed. They are single stills: nothing in them moves or speaks, so how long a picture shows, how his clock runs or a spoken line cannot be read from them. What is printed on them can: Breakapart's instructions and its clock reading (`0:07`, `1:03`), and the Ten Frame Mania tutorial's line. They are not his lesson tools: the "Shift left" lessons and the flash tool of the workshops were not shown at this check (since 2026-11-19 they are recorded in words, rules Q24).

This section is about **teaching**, which we follow. **Look** (his blue and grey halves, emoji pictures, the notebook rings, the buttons, the clock and the maze) is not reproduced and is not compared ([ADR 0005](../adr/0005-original-games-no-greg-tang-recreation.md), [originality/restyle.md](../originality/restyle.md)).

| His game | What the stills show | What ours does | Verdict |
| --- | --- | --- | --- |
| Math Limbo (`math-limbo-1-subitize-start.png` to `math-limbo-4-eight.png`), "Subitize within 10" | One ten frame of two rows of five, the top row full first: 9 as five and four, 7 as five and two, 8 as five and three. One kind of picture in every cell, a different kind each question. The child answers by tapping a numeral; all of 1 to 10 in one still, fewer in two others (9 gone; 1, 3, 7 and 9 gone) | Flash frame: the same frame, fill order and empty boxes in view. The pad never narrows | Matches on the model and fill order. Why numerals vanish cannot be told (Q19) |
| Breakapart (`breakapart-1-modes.png` to `breakapart-4-doubles-total.png`) | The sum is written horizontally (8 + 9 = box). Under the second number a bond: two boxes joined by two lines, named "Double" and "The rest" (8 and 1). It has no circle for the total; the total is the equation's answer. Boxes are answered in order, the box with the question mark first. Each box is filled from four consecutive numerals, with a Hint button drawn below (`breakapart-3`, `-4`). A clock counts up in the corner (`0:07`, `1:03`). The printed instructions (`breakapart-1`, `-2`) say "Incorrect answers are not accepted and add a 5 second penalty to your final time" and "Each hint adds 5 seconds"; a Hint removes one wrong numeral. That a child tries again after a refused pick is our inference. The menu offers Doubles, Make 10, Make 100 and Partial Sums, each at two levels | Make-ten mover writes the bond of the second number and the steps, with a total circle on top | Matches: the bond under the second number, parts then total. Differs from his play form: we draw a total circle (Q22, recorded). Differs, decided 2026-11-12 (section 18): four numerals with a hint (we keep an open pad), a wrong pick refused (we keep ours), Doubles, Partial Sums and Make 100 on his menu (parked, not built). His clock and 5-second penalties are not followed: answers stay untimed (R155). A still shows the clock as it stood but not how it runs |
| Numskill (`numskill-1-one-set.webp` to `numskill-3-two-sets-filled.png`) | No objects. Six numeral tiles are placed in sets of three boxes; in both filled sets the third number is the sum of the first two (2, 5, 7 and 2, 7, 9) and the same tile is reused | Nothing equivalent | Not built; parked by the owner, 2026-11-12 (section 18) |
| Ten Frame Mania (`ten-frame-mania-tutorial.png`) | "Show every number on the ten frame before a ball makes it through the maze." An empty two-row frame, a finger on the second cell of the top row, a lock beside the frame | The child never fills a frame; the app moves the counters | His on-screen "show me" appears to be touching cells of an empty frame (R163). The direction, numeral to picture, is an inference from the red 4 on the maze (the number to show is not stated). Ours is picture to numeral. Recorded as not built (R33, R34) |

## 14. Five and five, rechecked (2026-11-12)

Issue #18's skill, `g1-add-across-10-five-and-five`. Source: PD only, auto-captions, garbled in places. His words are the captions'.

| Item | What he says or shows | What we do (from the code) | Verdict |
| --- | --- | --- | --- |
| Place among the make-ten ways | PD: "What's the third strategy in my grade one curriculum? What if you're too lazy to move anything? Do you see a 10? Where's the 10?" Earlier in PD: "Do you see two different make 10 strategies in our curriculum" (moving one to the nine, moving four to the six) | Third, after the other way (`prerequisiteStage: 'missing'` in `src/engine/skills.ts`) | Matches. "Third" is stated; which of the first two comes first is a reading of the captions (rules Q6) |
| The idea | PD: "I'm not putting the six with the four. I'm saying there's a five and there's a five. So aren't I really thinking about the nine as what? Five and a four and the six as a five and a one." | Both numbers on ten frames, nothing moves, the two top rows turn the tens colour | Matches the idea. That the fives are the top rows of two ten frames is our reading: no page or screen shows his layout |
| The question | PD: "Do you see a 10? Where's the 10?"; also "If you tell me this is 10, what's this is the answer still 15, write the number bond for me" (garbled; uncertain reading) | "Here are 9 and 6. The top rows make 10. How many are in the bottom rows?", then "What's a 10 and a 5 called?" (`src/voice/catalogue.ts`) | Differs, recorded as an owner decision (a pad cannot point) |
| Two bonds | PD: "did you need an extra number bond?"; "a month from now when I'm doing teen numbers, does everybody agree I need two number bonds?" | The 9 as 5 and 4 and the 6 as 5 and 1, side by side | Matches |
| Steps | PD: "Write the equations. Are they the same number of equations or more? … I think you did that first. I think you did this next and I think you did this last"; "Did you actually need an extra equation?" (garbled; uncertain reading) | 5 + 5 = 10, 4 + 1 = 5, 10 + 5 = 15, said in that order, then "9 plus 6 is 15." | Matches on the number and order of steps. The forms are ours (recorded); his exact equations cannot be read |
| Why | PD: "I'm worried about a month from now … two digit plus two digit"; "put the fives together and then later it's put the tens together" | The steps put the fives together, then the rest, then add | Matches |
| Facts | His one example is 9 + 6 | Both numbers 6 to 9, both orders, doubles included (16 facts) | Our judgement, recorded |

## 15. Subtracting within 100, rechecked (2026-11-12)

Issue #12's skill, `g1-subtract-within-100`. Source: BW, auto-captions.

| Item | What he says or shows | What we do | Verdict |
| --- | --- | --- | --- |
| Method | BW: "25 minus six, what would you do to the six? … A five and a one. Why a five? Because what's 25 minus five. Isn't that kind of easy to do? 25 going five is 20. What's 20 minus one? 19. Kids shouldn't be counting down" | The ones first to reach the ten, then the rest: 25 − 5 = 20, 20 − 1 = 19 | Matches |
| Examples | BW: "52 minus five, what's the five, two and three? … 50 minus three is 47"; "84 minus … nine … 84 minus the four 80 … 80 minus the 5 75"; "103 minus … take away an eight" | Starts 21 to 99 not a multiple of ten, take 2 to 9 more than the ones; includes 25 − 6, 52 − 5, 84 − 9; excludes 103 − 8 | Matches; 103 − 8 is out by owner decision, recorded |
| What the child is asked | BW: "What would you do to the six?"; "What are you gonna take away first? Four. Then how much more? Five." | One answer, the difference, on the tens and ones pad; the missing stage asks the number taken | Differs, recorded (ticket #39) |
| The celebration | He says both steps (above) | "25 take away 5 is 20. Then 20 take away 1 is 19. 25 take away 6 is 19." | Matches |
| Words | DT, BW: "take away", "how much is left" | "25 take away 6. How many are left?" | Matches |
| The picture | BW's demonstration is on a ten frame (15 − 6: "your kid should know it's nine without counting because it's on a 10 frame"); nothing shows 25 | A ten comes down to the working frame as ten ones, then a cover | Cannot tell from this material; option A is the owner's choice |
| Grade | BW is a K-1 parent workshop | Grade 1 | Inferred, recorded (R100) |

## 16. Shift a ten, rechecked (2026-11-12)

Issue #11 part A, `g1-shift-a-ten`. Sources: DT and PD, auto-captions.

| Item | What he says or shows | What we do | Verdict |
| --- | --- | --- | --- |
| The steps | DT: "43 is really a 40 and a three … Can we still shift the 10? What do you see instead of a 40 and a three? … 30 and 13" (the caption drops the "30"; the next sentence says "Is 30 and 13 still 43?") | 43 as 40 and 3, then 30 and 13; facts 21 to 49, never a multiple of ten | Matches |
| Range | DT: "You see how it says 'shift within 50?'", and "Shift 10 pro" | Within 50 | Matches |
| What the child says | DT: "So what's the number bond? What are the two parts? … 30 and 1. I need you to shift a 10. Cross that out and move it over here. What's 30 and 1 the same as? … 20 and 11." "Pro": "Who can tell me the number bond after I shift the 10?" | Since #49 (2026-11-12): "Here are 43. One part is 40. What's the other part?" (3), then "Shift a ten. What are the two parts now?" (30), "One part is 30. What's the other part?" (13). Before #49 the second step was "Shift a ten. One part is 30. What's the other part?" (13) | Matches for the bond after the shift since #49. It differed: the child gave one part, where in his lesson demonstration the question asks for both parts, the audience being parents answering in chorus. Decided and built 2026-11-12 (issue #49; section 18), changing the step-two wording the owner accepted on 2026-11-12 for part A; the child answers each part in turn, the second asked as a missing part (R8). The bond before the shift still asks one part: three answers, not four (owner decision, 2026-11-12), because each part asked costs the accuracy gate (75.5% with two parts, 57.2% with three, 41.6% with four, of passing within 10 questions at 95% a part) and because he states the first bond himself in his second example and skips it in "pro". Asking both (his first example) stays built behind a switch, off, a recorded alternative. Entering the parts by picture option C is the owner's decision too (it shows both unknown parts, as his question asks, one tap per part) |
| Spoken words | "I need you to shift a 10", "Cross that out and move it over here", "the same as" | "Shift a ten.", "Cross out a ten and move it over." (help; the sentence is ours), "40 and 3 is the same as 30 and 13." | Matches |
| The bond | "Cross that out and move it over here"; what is crossed out is not stated (a ten block or a number in the bond: uncertain) | The bond written over in place: 30, the 40 and the 3 crossed out, an arrow marked 10 | Cannot tell; the owner's option A, recorded. No screen of it existed at this check (rules Q24). Since 2026-11-19 his tool's lesson is recorded in words: an X is drawn over one ten disc in the tens frame and a 10 disc appears in the ones frame, with "80" and "3", then "70" and "13", written below (OT G1 L102); so what he crosses out there is a ten in the picture, not a number in the bond. Not yet rechecked against ours |
| The purpose | DT: "shifting a 10 is what makes a kid good at regrouping"; "73 minus … 70 and three or … 60 and 13" | Part A only: the move. Using it to subtract (part B) is parked | Differs, recorded: parked by the owner, 2026-11-12, with the three choices weighed (section 18) |
| Priority | PD: "Here's the second most important tool. Shifting."; "This is a grade one skill" | Grade 1 | Matches |

## 17. The soft world behind question screens, checked (2026-11-12)

The question screens show the child's world behind the picture, still and softened under a wash (owner's decision from the live site, issue #37; [app.md](../app/56-a-soft-world-behind-the-question.md), Interpretation 56).

| Item | What he says or shows | What we do | Verdict |
| --- | --- | --- | --- |
| Backgrounds and decoration | Nothing about what stands behind a model. I searched all five transcripts for distract, decorat, glossy, cute, background, noise, fancy and fun. PD "go down to the level of distraction they need" is the caption for abstraction, not decoration; KE "distractors" are wrong answer choices in a test | The child's world behind every question | Cannot tell from this material. Our basis is the owner's decision and two papers read only as abstracts (design.md section 7), not his teaching |
| Pictures standing for counters | PD: "fancy intervention programs … are enamored with fruit and they want glossy photos because it's all about marketing"; "I don't want shapes … So guess what? I pick circles" (a range setting in his subitizing tool); "10 frames, emojis, okay, that's fun" | Solid circle counters | Matches for the model. His sentences are about what counters look like, not about scenery |
| Fun | PD: "we make math as fun as we can" | | Not against |
| His own screens | `math-limbo-2-nine.png` and the others: the frame on a white square on a flat blue half, the numerals on a grey half; `ten-frame-mania-tutorial.png`: a notebook page. No scenery and no characters | Scenery and a small character | Differs in look only; the owner's decision, not a teaching difference |

The teaching pages said "No decoration or animation on the question" on the strength of those two papers. That line is now corrected on each page: the question screens do show the world, his material is silent on it, and the papers are the only support.

## 18. Owner decisions on this audit (2026-11-12)

Each is recorded in full, with its reason, once, in [make-ten-mover.md](../teaching/make-ten-mover.md), "Owner decisions, 2026-11-12, on the fidelity audit" (the Numskill one in [bond-builder.md](../teaching/bond-builder.md)).

| Difference found | Decision | Why, in short |
| --- | --- | --- |
| No highlight before a group moves (R49, R131; BW "highlighted those three … pick them up") | Do it: issue #48, pictures first. **Done in Make-ten mover** (2026-11-12: gold tiles, a 500 ms hold, then the move); Bond builder's split not yet | He highlights before he moves; it was not recorded |
| Shift a ten gives one part, not both (DT) | Give both parts: issue #49, done 2026-11-12. Changed the step-two wording accepted on 2026-11-12 for part A | In his lesson demonstration the question asks for both parts (the audience is parents) |
| Breakapart's four numerals with a hint button (`breakapart-3`, `-4`; text in `-1`, `-2`) | Keep our open pad | A choice of four lets a child guess and narrows the answer; already declined for two-digit totals |
| Breakapart's wrong pick refused (printed text, `breakapart-1`, `-2`) | Keep ours | The first miss is what mastery tracking runs on; a second try follows help |
| Doubles, Partial Sums, Make 100 on his menu (`breakapart-2`) | Parked, not built | Partial sums is past the app's range; doubles must be read against his warning about a double as the go-to bond |
| Numskill (`numskill-1`, `-2`, `-3`) | Parked, not built | Only stills exist; what he asks of the child in it cannot be read (rules Q20) |
| Help the same whatever the wrong answer (R126) | Not built: the app will not keep what a child tapped on a wrong answer, on the device or anywhere (no tally, no new stored data). Issue #50 closed as researched and decided | The owner does not want more data kept about the children; R126 is about multiple-choice test preparation in the upper grades (KE); the current help already goes back to the concrete picture |
| Choosing the bond to subtract with (issue #11 part B) | Parked | Two-digit takes (DT 73 − 21, 73 − 27, 54 − 17, 92 − 26) go past grade 1 and need ADR 0001 widened; single-digit takes (73 − 5) are taught by take to ten and would add a method too soon |

## 19. True or false with a scale (Steady scale, issue #122, 2026-11-20)

Checked by the builder against his teacher guide's notes (TG K U3, K U4, K U7, K U8, G1 U2, G1 U3, G1 U4, read in full), the rule book and the research page [equal-sign-and-left-right.md](../research/equal-sign-and-left-right.md); not yet rechecked by an independent audit. Its teaching page is [steady-scale.md](../teaching/steady-scale.md). No child has played it.

| Item | What he says or shows | What we do | Verdict |
| --- | --- | --- | --- |
| "=" is "the same as" | From the first equations, in K and grade 1 (R20; TG K U3, K U4, G1 U3) | Every line that reads the statement aloud says "is the same as" (tested in `src/games/steady-scale/present.test.ts`) | Matches |
| The forms | True or false statements; the total first ("put the 5 = 4 + 1 form on show", TG K U7; G1 U2); an operation on both sides (TG K U7, K U8, G1 U4) (R20, R60) | Sum first within 5; total first in all three skills; both sides within 10 and 20; about half true; a false statement one number off by 1, and one trap, the first side's total straight after "=" (`3 + 2 = 5 + 1`) | Matches the forms. When the total first comes is judgement: from the first skill, which opens after the join's equation stage (R60 leaves when open). His G1 U4 `7 + 6 = 5 + 6`, false by 2, is not made |
| The scale | A scale stands for the equal sign: balanced is true, the lower side is the greater value; always with the equation it stands for, after the frame, the bond and the equation (TG K U3, K U4) | The same; the skills open after the join's equation stage | Matches |
| Each side, then the verdict | The child writes each side's sum under it, then judges (TG K U3, G1 U2) | Each side that adds is asked as a total, then "True, or false?" | Matches; also answers his rule against a guess (R143) |
| Predict, then check | R127 | Stands hold the beam until the verdict, then drop | Matches the rule. The stands are ours: his pictures are stills |
| The missing number | "What do you know about the other side?" (TG G1 U4) | The missing stage: the whole side's total, then the missing number; in the second place of a side asked as his missing part, never "4 plus what" (R8) | Matches |
| Frames | Five frame within 5 (R41; his scale pictures draw ten frames within 5 while his text says five frame); within 5 before within 10 (R92) | A five frame on each pan within 5; ten frames after | Matches the rule book |
| Taking away | His scale also subtracts (TG K U4, K U8, G1 U5) | Addition only | Differs, for the owner: the skill model has no taking away within 10 |
| Stages | His scale always shows the frames | Counters, numerals (the pans covered), missing; no blank, no speed stage | Differs on the covered pans (the app's stages), for the owner |
| Keys | Buttons say "True" and "False" | Each key a word and a small scale, because nothing may depend on reading | Differs, for the owner |
| Words | "Expression", "equation", `>` and `<` (TG K U4, G1 U2) | Not used | Differs, for the owner |
| See-saw puzzles | A missing value on a balanced or tipped beam, with shapes | Not built | Not built |

Open, for the owner (the teaching page's "Open decisions"): when a kindergarten child first meets it; the verdict keys; asking each side's total on every question; the mix of true and false; taking away; the stages; and, for every game, which lines count as reading an equation aloud (change 15).

## 20. Matching a picture to a bond or an equation (Many ways, issue #122, 2026-11-20)

Checked by the builder against his teacher guide's notes (TG K U3, K U7 matching pages D and G, K U9 matching page D, G1 U2, G1 U8, read in full), the rule book and the research page [models-and-representations.md](../research/models-and-representations.md); not yet rechecked by an independent audit. Its teaching page is [many-ways.md](../teaching/many-ways.md). No child has played it.

| Item | What he says or shows | What we do | Verdict |
| --- | --- | --- | --- |
| The match is on the parts | A frame of two kinds of shape matched to the bond or equation with those parts; his traps are a second card with the same total and different parts, and one that shares a number, "matching by the number 5 alone" (TG K U7, pages D and G) | Three cards: the right parts, the same total with other parts, and one that shares a part; within the teens, the digits read as parts and the ones a counter out | Matches his traps; which traps and how often is judgement |
| Then fill the blank | "Then write the missing part", "Then fill the blank" (TG K U7) | The matched card's blank is asked on the pad; the tap alone is never the whole answer (R143) | Matches |
| Ranges | A five frame matched to its bond (TG K U3, text only); within 10 (K U7); teens 13 to 19 as a full frame and a second (K U9) | `k-forms-to-5`, `k-forms-to-10`, `k-forms-teens` from 11 | Matches; teens from 11 differ, for the owner |
| Words and bond | Part, part, total; the labelled bond (R6 to R8, R52 to R55) | Bond builder's words and bond (tested in `src/games/many-ways/present.test.ts`) | Matches |
| Frames | Rows, top row first; five frame within 5; tens and ones colours (R38 to R41, R45, R92) | The same | Matches |
| Two kinds | Two shapes | One round counter, the second part a lighter tint with a dark rim; a teen's ten and ones in the tens and ones colours | Differs, for the owner |
| How the match is made | Two columns of five, joined by lines the child draws (R51) | One picture and three cards, a tap | Differs, for the owner (a drag to match is open) |
| Taking away | His K U4 and G1 U2 pages match crossed-out counters to a bond or a subtraction | Not built | Differs, for the owner: the skill model has no taking away within 10 |
| Grade 1 | His grade 1 guide has no matching within 20 (G1 U2 takes away within 10; G1 U8 names two-digit numbers) | No grade 1 skill; a grade 1 child meets the kindergarten skills as placement | Differs from issue #122's "within 20 for grade 1", for the owner |
| Other forms | Tallies, dice, fingers, number names, "2 ten 3" | Not used | Not built |
| Stages | Every matching page has a picture on one side | Counters only, as Match maker | Matches; stages beyond counters are open |

Open, for the owner (the teaching page's "Open decisions"): anything of its own for grade 1; the tint of the second part; stages beyond counters; the other two cards; a drag to match; the place in each world.

## Changes that would bring us closer, to him or to the evidence

Rows 1 to 14 bring a game closer to his teaching (2026-11-11). From row 15 (2026-11-19) each row is the work a decided rule in [rules.md](../teaching/rules.md) calls for, whether the rule follows him or differs from him on evidence; the rule number says which, and each row says what the code does today.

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
| 10 | Add total-first equations (14 = 8 + 6) (R20, R60; see row 15) | Small | No |
| 11 | Subtraction within 100 (R81) and shift a ten, the regrouping of section 6 (R85, R86) | Large | Was yes. **Take to ten within 100 done** (issue #12, branch `feat/12-subtract-within-100`; the ADR 0001 amendment of 2026-11-12 widened the grade 1 cap that far only); the other methods within 100 are not; shift a ten within 50 is built (issue #11 part A); choosing the bond to subtract with (part B) is parked (section 18) |
| 12 | Subitize past 20 in kindergarten | Medium | Was yes; the ADR 0001 amendment widened the kindergarten cap. **Done** (issue #13, branch `feat/13-quantities-to-100`) |
| 13 | Correct the design doc's claim that flash durations "rest on his practice" | Small | No. **Done** (c67c87b) |
| 14 | His "Shift left" lessons are now recorded in words (rules Q1, Q24, 2026-11-19): his tool draws the make-ten move side by side and teens stacked. The owner looks at that to settle the two-frame orientation. The lessons themselves need no change: adding across 10 builds their make-ten (section 4) | Small | No |
| 15 | Mix in total-first, both-sides and true or false equations beside the forms written today (R20, with row 10), and say "is the same as" whenever a line reads a written equation aloud. **Decided 2026-11-20**, replacing the narrower wording first accepted that day: follow him on the spoken word. Whenever a line reads a written equation aloud, the equal sign is said "is the same as"; "is" and "makes" stay for lines that only work something out, such as the two make-ten steps, which stay as the owner named them; the equation formats are the main work. Today every equation a question writes has the operation on the left of "=" (8 + 6 = ☐, 14 − ☐ = 8, ☐ + 8 = 14) but one: shifting a ten's missing stage writes the total first, 43 = ☐ + ☐, each part filled in as it is answered (`src/games/make-ten-mover/present.ts` line 900), and asks in total and part words ("The total is 43. What are the two parts?"). There are no both-sides or true or false items. No line says "equals". **Lines said while their equation is on screen** (checked against the code on 2026-11-20; a list of fact, not a decision on which of them change): Flash frame's celebration, the card 7 + 3 = 10 (30 + 7 = 37; 10 + 4 = 14) said "7 and 3 make 10." ("30 and 7 make 37."; "A 10 and a 4 is called 14.") (`src/games/flash-frame/present.ts` lines 176 and 245 to 251), and, after a wrong fix at the missing stage, "It's 3. 7 and 3 make 10." over 7 + ☐ = 10 (line 242, and the same for a teen or a quantity past 20); Bond builder's celebration, the card 2 + 3 = 5 said "2 and 3 make 5." (`src/games/bond-builder/present.ts` lines 183 and 205, and for a join 243 and 257), and, after a wrong fix at the missing stage, "It's 3. 2 and 3 make 5." over 2 + ☐ = 5 (lines 202 and 255); in Make-ten mover, subtracting within 20's celebration, the card 14 − 6 = 8 said "14 take away 6 is 8." (the missing part way: 6 + 8 = 14, "6 and 8 make 14."; lines 827 to 832); the next ten's celebration, the card 65 + 5 = 70 said "65 and 5 make 70." (line 702); shifting a ten's missing stage after a wrong fix of a ones part, 43 = 30 + 13 written and "It's 13. 43 is 30 and 13." said (lines 922 to 926 and 943); after a wrong fix at a missing stage, "8 and 6 make 14." over ☐ + 6 = 14 (line 639; five and five, line 540), "65 and 5 make 70." over 65 + ☐ = 70 (line 699), and the missing part way's "6 and 8 make 14." over 6 + ☐ = 14 or ☐ + 8 = 14 (line 826); the make-ten steps, which the card and the shown work write as equations while they are said (`addWork`, `fivesWork`, `takeWork`): "8 plus 2 is 10. Then 10 plus 4 is 14." (line 649), five and five's three steps (line 549), "25 take away 5 is 20. Then 20 take away 1 is 19." (line 1041), and, with an answer shown, "A 10 and a 4 is called 14." or "90 and 4 make 94." (lines 541 and 640); Match maker's same pair, written 6 = 6 (`src/games/match-maker/view.ts` line 29) and said "They're the same. 6 and 6 are the same." (`src/games/match-maker/present.ts` line 118). Said with no equation of their own on screen: "It's 2. 8 and 2 make 10." at the counters stage (line 637); "It's 8. 6 and 8 make 14." over 14 − 6 = ☐ in the take ways (line 826); "6 and 19 make 25." (line 1034); the fact said after the steps at a celebration, "8 plus 6 is 14." and "25 take away 6 is 19.", which no card writes (lines 549, 649 and 1041); the help's moves ("That makes a 10.", line 628) and five and five's breaks ("9 is 5 and 4.", line 530); Bond builder's "Two groups of 3 is 6." (line 183); Match maker's "7 is 3 more than 4.", for a pair that differs, whose card writes no "=" (`src/games/match-maker/present.ts` lines 91 to 94). **Not decided, and open:** which of the lines said while their equation is on screen count as reading an equation aloud, and so change; the owner gave no test for it. It is to be agreed with the owner when this change is built. Cases already noticed: Match maker's same-pair line ([match-maker.md](../teaching/match-maker.md)); Flash frame's teen line, "A 10 and a 4 is called 14.", which names the teen as R5 asks, so R5 also governs it; the make-ten steps, which the owner named as staying but which are written on the card while they are said; and the answers said after a wrong fix at a missing stage, over the written question whose box is that answer. **Already fits:** shifting a ten's celebration card, 43 = 40 + 3 and 43 = 30 + 13, said "40 and 3 is the same as 30 and 13." (line 950; `LINES.sameAs`, `src/voice/catalogue.ts` line 231). **Steady scale** (section 19, 2026-11-20) asks the total-first, both-sides and true or false forms in a game of its own and reads every statement with "is the same as"; the forms the other games write are as they were | Medium | No. No ADR changes. The spoken word follows him (R20), so there is no difference from him to record |
| 16 | After every answer to a flash, show the picture again and let it stay; add "look again" to practice and warm-up questions; count a look again as help used (R117). **Decided 2026-11-20** for delayed checks and placement questions: on a delayed check the answer is recorded first, with no hint, no "look again" and no second try, so nothing is shown again before the answer is recorded; after a miss the picture is then shown, and the miss stands (evidence, adults only: R177, Pashler and others 2005, word pairs, a final test one week later; carrying it to a child's check is judgement). A placement question is unchanged: nothing is shown after a miss. Neither offers "look again". After a right answer on a delayed check the game today shows the celebration, with the picture, as after any right answer (`src/session/runner.ts` line 192; the `celebrate` case of `src/games/flash-frame/present.ts`, line 245, and of `src/games/bond-builder/present.ts`, line 203); the decision does not change that. Today, in Flash frame and in Bond builder's fast stage, the picture already comes back after a right answer (for "how many more", and in the celebration) and after a helped wrong first try, and stays; after a wrong answer on a delayed check or placement nothing is shown ("Next one."; the `moveOn` case of `src/games/flash-frame/present.ts`, line 254, keeps the flash hidden). There is no way to ask for the picture again ([Interpretation 2](../app/02-no-show-it-again-before-the-first-answer.md)), and the engine has nothing that records a replay | Medium | No, with [ADR 0002](../adr/0002-mastery-accuracy-window-plus-delayed-checks.md) as clarified on 2026-11-20: "unhelped" means no help before the answer is recorded, so the picture after a recorded miss on a check is allowed, and no "look again" is offered on a check. Changes [Interpretation 2](../app/02-no-show-it-again-before-the-first-answer.md) |
| 17 | Name the subtraction ways to the child as he does: the make 10 strategy, the from 10 strategy, the missing part strategy (R12). Today no spoken or written line names any way, the make 10 strategy included; the names are skill ids only (`g1-subtract-across-10`, `g1-subtract-from-ten`, `g1-subtract-missing-part`). `src/games/spoken.test.ts` forbids naming the from 10 and missing part ways, citing R12 as it read before (`STRATEGY_NAME`, line 18; the avoid table, line 31); it changes with the names | Small | No |
| 18 | Add choosing the way as a skill of its own, not a fifth stage (R135, **decided 2026-11-20**). It opens once every way is secure. The child sees a sum and picks which number to break; any valid way is right, and which way was chosen is not scored. It is built last of the points decided on 2026-11-20. **Not decided, and open:** how a child chooses among the subtracting ways; the decision describes only choosing which number to break in a sum. Today each subtracting method is its own skill, met one at a time, with no point where the child picks; adding's three make-ten ways are separate skills in the same way, each opening when the one before is secure (row 5), with no choice either | Large | No. [ADR 0001](../adr/0001-grade-caps-and-depth-stages.md)'s four support stages stand unchanged: choosing is a skill, not a stage |
| 19 | In kindergarten, teach 6 to 10 as "5 and some more" explicitly, unflashed, before 6 to 10 are flashed (R180). Today `k-see-6-to-10` flashes from its first (counters) stage (`flashCounters: true` in `src/engine/skills.ts`) once `k-see-to-5` passes its counters stage, and no line says "5 and some more"; its celebration says the pair to 10 ("7 and 3 make 10.") | Medium | No |
| 20 | Never block or penalise counting on (R179). Nothing to build today: answers are untimed, response times are recorded but used by nothing (`src/engine/record.ts`), and no game checks how an answer was reached. Listed so that a later speed or method check keeps it true | None | No |
| 21 | Let `src/games/spoken.test.ts` allow "less" with numbers (R15). Today its avoid table bans "less" in any line, citing R15 (line 37). No line says "less", so it passes; it is stricter than the rule, and needs changing only before a line uses "less" with a number | Small | No |
| 22 | Let `src/games/spoken.test.ts` allow "left" and "right" alongside a highlight from grade 1 (R16). Today its avoid table bans both words for every grade, citing R16 and R139 (line 39). No line says them, so it passes; it needs changing only before a grade 1 line uses them | Small | No |
| 23 | When adding, ask three things in order at the counters stage: how many to make 10, how many more, then the total; the later stages keep the one question each asks today (the total at the blank and numerals stages, "What's 8 plus 6?"; the missing number at the missing stage, "The total is 14. One part is 8. What's the other part?", with 8 + ☐ = 14); give the steps no names (R10, R165; **decided 2026-11-20**). Today the counters stage asks "What goes with 8 to make 10?" (R2), then the total ("What's a 10 and a 4 called?"); the other way asks the same of its numbers, five and five asks "How many are in the bottom rows?", and within 100 the total is "What's 90 plus 4?"; the rest ("how many more") is never asked; the celebration says the steps as equations, "8 plus 2 is 10. Then 10 plus 4 is 14.", with no names. `src/voice/catalogue.test.ts` (lines 54 and 55) and `src/games/spoken.test.ts` (line 222) hold that celebration line under R10; the decision is about what is asked. When subtracting by taking to ten, ask the same three at the counters stage: how many to take away to reach 10, how many more to take away, then the answer; the later stages keep the one question each asks today; the steps stay unnamed (R76, **decided 2026-11-20**, following his tool: "Subtract how many to make 10?", "Subtract how many more?", then the equation's answer, OT G1 L57 C; R165). Today that way's counters stage, within 20 and within 100, asks only for the difference, once the moves have landed: "14 take away 6. How many are left?" (`LINES.takeAwayHowMany`; `src/games/make-ten-mover/present.ts` line 806, and line 1013 within 100). The other subtracting ways (from 10, missing part) keep the questions they ask today; nothing is decided for them. **Still open, not decided:** how the three questions apply to the five and five way (R73), where nothing is moved, so there is no "how many to make 10"; his tool asks, for that way, "A number bond for 7: 5 + ___", "A number bond for 6: 5 + ___", then "What is the total? ___ + ___" (10, then the ones), then the equation's answer (OT G1 L44 C, [reference/greg-tang/online-tools.md](../../reference/greg-tang/online-tools.md)) | Small to medium | No |
| 24 | After a wrong answer, show the model and let the child try again (R177). **Decided 2026-11-20** for delayed checks and placement questions: on a delayed check the answer is recorded first, with no hint, no "look again" and no second try; after a miss the model is then shown (for a flash, the picture), and the miss stands (evidence, adults only: R177, Pashler and others 2005, word pairs, a final test one week later; carrying it to a child's check is judgement). A placement question is unchanged: nothing is shown after a miss. Today a practice or warm-up question already does what R177 asks: a wrong first try brings the model into view with "Let's look together" and the question again, and a wrong second try shows the answer with the model, then goes on (`hints` true for practice and warm-up, `src/engine/plan.ts` lines 66 and 67: `const helped = kind === 'practice' || kind === 'warmup';` then `hints: helped`; `src/session/runner.ts` lines 202 to 213). A wrong answer on a delayed check or a placement question shows nothing and allows no second try: the question ends at once, the picture stays as it was asked (a flashed picture stays hidden; Match maker's two numbers stay in view, unmatched) and the line is "Next one." (`src/session/runner.ts` line 212; the `moveOn` case in each of the four games' `present.ts`). So placement already does what was decided; the work is the model after a missed delayed check | Small to medium | No, with [ADR 0002](../adr/0002-mastery-accuracy-window-plus-delayed-checks.md) as clarified on 2026-11-20: "unhelped" means no help before the answer is recorded, so the model after a recorded miss on a check is allowed; a check still gives no second try. Placement questions stay unhelped (`src/engine/plan.ts` line 34) |

Not recommended: timing answers, or copying his Start/More/Total box or any worksheet page layout. (The joined bond itself is standard notation, drawn the way he draws it: ADR 0010.)

## 21. Story problems (Story boxes, 2026-12-21)

Checked by the builder against the notes of his teacher guide (TG K U5, U7, U8; G1 U1, U2, U6, by search) and two pictures (G1 U1 image09, K U5 image11), and the rule book; rechecked by an independent reviewer on 2026-12-22, who added the two rows on the answer and on what comes before stories. Its teaching page is [story-boxes.md](../teaching/story-boxes.md). No child has played it.

| Item | What he says or shows | What we do | Verdict |
| --- | --- | --- | --- |
| Part or total | At each line ask whether the number is a part or the total, and put it in the diagram | Each number of the story is placed in a box as its sentence is told | Matches |
| Two readings | Read once for what it is about, then line by line | Line by line only | Differs, for the owner |
| Diagram | A total over two parts, labelled, "?" for the unknown | The same arrangement in our own boxes | Matches |
| Order of the unknowns | Result, change, start; start optional in grade 1 (R103) | The same; the start is asked in grade 1 | Matches; the start in grade 1 is for the owner |
| Ranges | Within 5, then 10, in kindergarten; within 20 in grade 1 (R96, R102) | The same; within 20 every story crosses ten | Matches; crossing ten every time is judgement |
| Words | No "more means add" (R142) | "More" only for who comes, with every kind of unknown | Matches |
| Equations | The child writes the subtraction and the addition | Both shown at the end | Differs, for the owner |
| Answer | In a sentence | A number on the pad | Differs, for the owner (the teaching page) |
| Before stories | "Learning problems" first | None | Differs, for the owner (the teaching page) |
| Kinds of story | Add-to, put-together, take-from, take-apart; comparing in grade 1 | The first three | Not built: take-apart with both parts unknown, comparing, three addends |

Open, for the owner (the teaching page's "Open decisions"): reading the whole story first; comparing stories. (Grade 1 complete waits for these stories: owner, 2026-12-22.)

## 22. Equal parts (Equal cuts, 2026-12-23)

Checked by the builder against the notes of his teacher guide (TG K U12, G1 U7); rechecked against the same notes by an independent reviewer the same day, who found every row true and four things missing, added since. Its teaching page is [equal-cuts.md](../teaching/equal-cuts.md). No child has played it.

| Item | What he says or shows | What we do | Verdict |
| --- | --- | --- | --- |
| The task | Draw lines on a blank shape to make 2, 3 or 4 equal parts | The same, by tapping and dragging | Matches |
| Shapes | Bars, then squares, then circles, in both grades | The same order; circles in grade 1 only | Matches; the grade is judgement |
| Order of the parts | Halves, fourths, thirds | All three from the start | Differs, for the owner |
| Dots first | A dot where each line goes, then the line | Dots on the edge only after a miss; a circle's middle is always marked | Differs, for the owner |
| Which cuts count | Any equal parts, diagonal cuts and triangles too | Straight cuts across and down, and through or from a circle's middle | Differs, for the owner |
| Naming, then drawing | Parts are named on ready-drawn shapes before the child draws any | Cut first, then name what was cut | Differs, for the owner |
| Triangles, turned shapes, the same fraction across shapes | Shown in the units | None | Not built |
| Names | 1 half, 1 third, 1 fourth; the name is the unit | The same three | Matches |
| Counting parts by name | "1 third, 2 thirds, 3 thirds" | Not said | Not built |
| Equal or not equal | First, before drawing | Not asked | Not built |
| Several parts, the rest, written fractions, comparing | Grade 1 and the end of kindergarten | None | Not built |

## 23. Grade 2's first nine skills (2026-12-27)

Built from his grade 2 guide, units 1 and 3, as the [grade 2 skill map](../teaching/grade-2-skill-map.md) records row by row.

- **Followed:** the order (tune-up to 100, then operations to 100); the pair that makes ten first; tens before ones; a bond for each of two numbers added; shifting a ten before taking away; tens as discs marked 10.
- **Ours, by judgement:** each step asked as its own answer at the counters stage; one question in three of the take aways needs no shift; no blank stage except for shifting; the ranges in [ADR 0001](../adr/0001-grade-caps-and-depth-stages.md).
- **Differs, for the owner:** no bonds for three two-digit numbers; a bond for the first number only when taking away; equations always written across (R149), where his grade 2 also writes in columns.
- **Left for later:** a pair of ones that makes a ten spotted across two-digit numbers, and "How do you know?".

## 24. Two ways to a total (Bridge builder, 2026-12-27)

Checked by the builder against the notes of his teacher guide (TG K U5, U7, U8); not yet rechecked by an independent audit. Its teaching page is [bridge-builder.md](../teaching/bridge-builder.md). No child has played it.

| Item | What he says or shows | What we do | Verdict |
| --- | --- | --- | --- |
| Several right answers | A total is given and any pair that makes it is right | The same | Matches |
| Finding them all | "Shift 1" finds every pair in order | Two different ways, in any order | Differs, for the owner |
| Turned-round pairs | 4 and 1, and 1 and 4, are two bonds; children record both | They are one way | Differs, for the owner |
| Three parts | Three parts that make 10, in kindergarten | 2 or 3 parts, in grade 1, for 11 to 20 | Differs: the grade and range are judgement |
| Model | Two five frames, ten frames, number bonds | Lengths over a gap | Differs: reason on the teaching page |
