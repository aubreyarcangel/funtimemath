# Bond builder

Two parts and their total, as a number bond. First the child puts two parts together and says the total ("One part is 2. The other part is 3. What's the total?"); then a total is split into two parts and the child says the missing part ("The total is 5. One part is 2. What's the other part?"), in his words (rules R6 to R8, R105). Code: [src/games/bond-builder/](../../src/games/bond-builder/). Shared notes and the rule for this page: [README.md](README.md). Words in **bold** are defined in [CONTEXT.md](../../CONTEXT.md).

## Skills and stages it views

Bond builder is a view onto these skills of the shared **skill model** ([engine.md](../engine.md)). It keeps no progress of its own: every question comes from `planSession` and every answer goes back through `recordAnswer`. Each question is one **number bond (part-part-total)**: a **join** gives the two parts and asks the total; a split gives the total and one part and asks the other part.

| Skill | Grade | Picture | Totals and parts | Stages |
| --- | --- | --- | --- | --- |
| `k-join-to-5`: the total of two parts within 5 | K | **five frame** | totals 2 to 5, parts 1 or more | counters, blank, numerals, missing |
| `k-join-to-10`: the total of two parts from 6 to 10 | K | **ten frame** | totals 6 to 10, parts 1 or more | counters, blank, numerals, missing |
| `k-split-to-5`: split totals to 5 into two parts in several ways | K | **five frame** | totals 2 to 5, parts 1 to total − 1 | counters, blank, numerals, missing, fast |
| `k-split-to-10`: split totals 6 to 10 into two parts in several ways | K | **ten frame** | totals 6 to 10, parts 1 to total − 1 | counters, blank, numerals, missing |
| `g1-pairs-to-10`: know all pairs for each total to 10, including the missing part | 1 | ten frame | totals 1 to 10, parts 0 to total | counters, blank, numerals, missing, fast |
| `g2-add-tens`: add tens as units | 2 | ten frame of discs marked 10 | tens from 10, total 20 to 100 | counters, numerals, missing |
| `g2-subtract-tens`: take tens from tens | 2 | the same | from 20 to 100, a ten at least left | counters, numerals, missing |

Bond builder opens for a kindergarten child once `k-see-to-5` passes its counters stage, with `k-join-to-5`. Each split skill opens once the join of its range passes its counters stage (`k-split-to-10` also needs `k-split-to-5`). A new grade 1 profile meets the four kindergarten skills here first, as unhelped placement sets at the counters stage. A skill whose placement fails opens at counters only once its prerequisites are met, as for a kindergarten child; until then it stays locked ([engine.md](../engine.md), Interpretation 39). So a grade 1 child who fails `k-see-to-5` and every Bond builder placement finds Bond builder gone from the hub until `k-see-to-5` passes counters.

## Two parts to the total (the joins)

| Stage | What the child sees and hears | Answer |
| --- | --- | --- |
| **counters** | Both parts in view at once: the first part in its own place, the other in the frame; nothing to tap, nothing covered. The bond above the picture, labelled, its total a question mark. "One part is 2. The other part is 3. What's the total?" | The total. |
| **blank** | The empty frame and place, and the labelled bond with no numbers. "Picture 2 counters and 3 counters. One part is 2. The other part is 3. What's the total?" | The total. The **voice gate** applies. |
| **numerals** | The labelled bond only: ? on top, 2 and 3 below. The same question. | The total. |
| **missing** | 2 + 3 = ☐, each number labelled (part, part, total). The same question. | The total. |

Help, a wrong fix ("It's 5. 2 and 3 make 5."), the celebration ("2 and 3 make 5.", equal parts "3 and 3 make 6. Two groups of 3 is 6.") and delayed checks are as for a split, below.

## Splitting a total (the missing part): what the child does, and why

| Stage | What the child sees and hears | Answer | Why |
| --- | --- | --- | --- |
| **counters** | The frame with all the counters, and the labelled bond above it with only its total written; "Here are 5." Once that has been said it stays until the child taps the counters (a tap during the line does nothing). Then the part leaves the frame as one group for its own place beside it, and the rest stays in the frame under a plain cover; the bond shows 5, 2 and a question mark. "The total is 5. One part is 2. What's the other part?" | The covered part. Then the cover lifts. | Predict, then check: the child commits to how many are hidden, then sees them. The whole stays in view as one quantity before it is split, and the split is a group move, never one by one. |
| **blank** | An empty frame, and the labelled bond with no numbers (a question mark for the part asked). The numbers are only spoken: "Picture 5 counters. The total is 5. One part is 2. What's the other part?" | The other part. | Visualising the split without counters. The **voice gate** applies: muted, it does not count. |
| **numerals** | The number bond: the total on top, the given part and a question mark below, joined by lines and labelled "total", "part", "part". The same question. | The other part. | The same bond in symbols, only after the counters stage has passed (the engine's order rule). |
| **missing** | An equation with a missing part: 2 + ☐ = 5, each number labelled (part, part, total). The same question. | The missing part. | The part-part-total relation as an equation. |
| **fast** | The labelled bond (5, 2, ?) above the picture. "Look!" The split picture (the part in view, the rest covered) **flashes** at the engine's current duration, then hides; the bond stays. | The covered part. | Speed applies only within 5 (kindergarten) and within 10 (grade 1). Nothing is tapped first: the picture is already split. |

Throughout:

- Counters sit in rows of five, fives first. Both parts are drawn in the ones colour, the same in every game; the parts are told apart only by where they sit. The cover is plain and neutral.
- The counters keep their size throughout. The group move and the cover happen while the question is being presented, before it is asked; nothing moves once the question is asked, and with reduced motion nothing slides: the split appears and the question is asked at once. Nothing of the covered part is on the page until the cover lifts.
- Every prompt is spoken, with a tap-to-repeat button. Answers are taps on a number pad from 0 to the skill's largest total (0 to 5 for split-to-5, 0 to 10 otherwise). The answer is never timed; only the fast stage's picture is.
- The bond is drawn the standard way (R52 to R54): the total in a circle on top, the two parts in smaller circles below, each joined to the total by a line, labelled "total" and "part" while the child is learning it (R55). It sits above the picture on a picture stage (where the celebration card takes its place) and, in landscape, beside the picture's place on the numerals stage. Once the answer is shown it shows every number.
- A right first try gets a short celebration that restates the maths: "2 and 3 make 5." It stays until its line has been said, then a short hold (owner decision, 2026-11-12: [app.md](../app.md), "How long worked maths stays"). When the parts are equal it says the parts, then the same quantity as groups: "3 and 3 make 6. Two groups of 3 is 6." (R6, R14). What each says, and why: the card shows 3 + 3 = 6 and the bond shows 6 as 3 and 3, so the voice first says what they show, as for every other bond; then it says the equal groups in his words ("two groups of 3", R14, R89), in words only, since there is no notation for groups here. The wrong fix says only the parts ("It's 3. 3 and 3 make 6."), as the card and the bond show them. R14's "avoid '4 and 4' when you mean equal groups" is kept: "3 and 3" names the bond's two parts, and the groups are said as groups. Until 2026-11-11 the celebration said only "Two groups of 3 is 6." while the card showed 3 + 3 = 6 and the fix said "3 and 3 make 6"; a review found them disagreeing. This is the equal-groups way of seeing in [design.md §2](../design.md#depth-never-bigger-numbers): no multiplication sign, not tracked as a skill, and nothing else changes.
- After a wrong first try on a helped question there is no buzzer and no "wrong". At the counters stage the cover lifts and the model stays; at the other stages the counters model (both parts, nothing covered) appears and stays. The child fixes the answer with it in view. A wrong fix shows the answer, calmly, and the question moves on.
- **Delayed checks** and placement look and sound exactly like practice up to the answer. After a wrong first try they move on with "Next one." and nothing is revealed.
- A repeat tap does not answer for the child. After a wrong first try the fix is asked on the same pad, so the second tap of a quick double tap on the same key (beginning less than 400 ms after the first) is ignored; a tap on any other key, however quick, answers the fix, and any tap that begins later answers as usual ([app.md](../app.md), "Pad guard"). It is not a time limit on answers.
- A part of 0 is shown as an empty group, and a covered part of 0 as nothing under the cover (`g1-pairs-to-10` only).
- The first question of a stage the child has never answered is never a double (R68, R137): 2 = 1 + 1 or 6 = 3 + 3 does not open a stage. That holds for every kind of question: a grade 1 child's placement, the warm-ups padding it, a delayed check and practice, so a new grade 1 child's first Bond builder question is never 1 + 1. The one exception is an item brought back one stage lower after two misses, which the child has already met. Only the first question of a stage is guarded; after it doubles come as often as any other bond, and nothing orders the other bonds from easy to odd ([engine.md](../engine.md) Interpretation 34).

## Tens as units (grade 2, issue #156)

3 tens and 4 tens make 7 tens, so 30 + 40 = 70. The frame holds discs marked 10, one for each ten, and the child answers on 10 to 100. Adding is a join, as above. Taking away writes `80 − 50 = ☐` at every stage; at the counters stage the tens taken leave the frame and the rest are covered until answered. The celebration says it in tens and in numbers.

- **His:** tens as the unit, "2 tens plus 6 tens equal 8 tens" and taking tens away (his grade 1 guide, unit 10; his grade 2 unit 1 assumes both), and discs marked 10 in a tens frame (his grade 2 pictures, units 1 and 3). **Ours:** the tens leaving the frame under a cover, and no blank stage.

## Following his teaching (ADR 0010)

Rule numbers are from [rules.md](rules.md); the source codes (KE, PD, SC, BW, DT, K 02tt30 p.6) are its.

| Point | Rules | Where in the reference | What Bond builder does |
| --- | --- | --- | --- |
| Two parts to the total before a missing part | R103, R105 (inferred) | KE "result unknown in K"; K 02tt30 p.6 "count on to find the total" | A join skill in each range comes before the split skill; the split opens once the join passes counters |
| Words: part, total, "What's the other part?"; total, never whole | R6, R7, R8, R13 | KE "part, part, total", "what's the other part"; R7 owner decision | Every missing-part question: "The total is 5. One part is 2. What's the other part?"; every join: "One part is 2. The other part is 3. What's the total?" |
| Never "5 plus what equals 6", "5 and what make 6" | R8, R140 | KE "instead of five plus what equals six" | Not said anywhere (tested over every skill and stage) |
| The bond drawn: total on top, parts below, joined, parts smaller | R52, R53, R54 | K 02tt30 p.6 (shape); PD "parts are drawn smaller", "I standardize on that symbol" | One bond symbol, the same in every game and at every age (R54: a deliberate difference, below) |
| Label part, part, total while learning; unknown as a question mark | R55 | KE "label things part, part, total", "question mark is fine" | The bond's circles are labelled; a missing-part equation's numbers are labelled under them; the unknown is "?" in the bond, a box in an equation |
| Show the views together | R27; R28 partly | PD "doing it all at the same time" | The bond stands with the counters on every picture stage. Partly R28: the missing stage shows the equation without the bond, the counters show only with the model after a wrong first try on a written stage, and the equation is never shown with the counters |
| Every way to make a number | R66 | SC "all the ways to make a nine" | Every split of each total is an item |
| A double is not the first bond | R137; R68 partly | PD "expanded form by a mile"; KE "maybe you don't pick a double" | Never the first question of a stage the child has not answered, in placement, warm-ups, checks and practice (R137). Partly R68: the rest of it (expanded form first, easy bonds before odd ones) is not built (below) |
| Equal groups said as groups | R14, R89 | DT "two groups of four" | "3 and 3 make 6. Two groups of 3 is 6.": the parts as the card shows them, then the groups |
| Groups, not ones; no scattered counters | R43, R44 | SC "I don't want to be working in ones" | Counters in rows of five; the part moves as one group |
| Predict, then check | R36; R127 partly | PD "we always predict then we do it" | The counters stage's tap, split and cover; the cover lifts after the answer. Partly R127: "Were you right?" is not asked (an agreed difference, below) |
| Never rush | R119, R120 | KE "should they be rushed? Never" | Answers untimed; only the fast stage's picture flashes |

Deliberate differences, **owner agreed, 2026-11-11**:

- **"Were you right?" is not asked after the reveal** (R22, R127). The child predicts, the cover lifts, and nothing asks them to say whether they were right.
- **48 skills share 12 mastery creatures** until the owner restyles the rewards ([app.md](../app.md), Rules, "Rewards"). His guide says nothing about rewards; his lesson games show a star count (Q16).

Deliberate difference, **owner agreed, 2026-11-14** (issue #102, decision 3, after trying the prototype on a phone):

- **On a phone held upright, the split is drawn stacked** ([Interpretation 62](../app/62-wide-pictures-stacked-on-a-phone-held-upright.md)): the part's place above the frame, each as wide as the picture, and the part moves up out of the frame into it instead of across. The same counters, cover and move as the wide split; the iPad, held either way, and a phone held sideways draw it side by side as before. The reason is size: stacked, the counters are about twice as large on the narrow screen. What the reference says (checked 2026-11-14; rules Q1, and issue #102's summary): his material is silent on how these pictures are arranged, or leans towards stacking: one grade 1 worksheet card stacks two ten frames (G1 `02tt11.pdf` p.4), and he says "take two from the bottom and move it up" (BW) and "move those four down here" (PD). No rule says how a picture or an answer key is arranged. So stacking breaks no rule of his; it differs from this game's own wide picture, which stays the iPad's.

Deliberate difference, **owner decided, 2026-11-19**:

- **One bond shape for all ages** (R54). His guide draws circles in kindergarten and the quicker "^" in later grades, and his tool a roof over boxes in grade 1; ours keeps the one joined shape, total on top, for every age. Basis: a fixed layout for beginners ([research](../research/models-and-representations.md), weak; older participants).

Differences not yet agreed (judgement, for the owner):

- **A numerals-only game of part, part, total: parked, not built** (owner decision, 2026-11-12; his Numskill stills, OG `numskill-1-one-set.webp`, `numskill-2-three-sets.png`, `numskill-3-two-sets-filled.png`). No objects: six numeral tiles are placed in sets of three boxes, and in both filled sets the third number is the sum of the first two (2, 5, 7 and 2, 7, 9). Nothing here asks the child to pick which numbers go together. Only the stills exist, so what he asks of the child in it cannot be read (rules Q20).
- **The joins as their own skills.** His material gives the order (inferred) but no split into skills; we made the total-from-parts form a skill of its own in each range so it gets the whole counters-to-missing path before the split.
- **A missing-part equation is labelled under its numbers**, not drawn as a bond beside it. R55 says to label the bond; we label the equation's numbers so the missing stage stays an equation.
- **The blank stage shows the bond with no numbers**, so the numbers stay only spoken (the voice gate).
- **The off-screen prompt says "total" and "part"** with no picture in front of the child; the words were labelled on screen during the session. R55 asks for the labels while learning.
- **Predict, then check, at age 5** (R36) is his; his kindergarten guide teaches it with the teacher leading, and no result for a child alone is reported (Q9).

Not a difference: **the ten is not drawn in a ring** anywhere in Bond builder; there is no make-ten move here, so R50 does not apply.

Not built yet (open, not agreed differences):

- **The four equations of one bond** (R59), and showing a frame as equal groups both ways (R62).
- **A teen's go-to bond as expanded form** (R61) and **moving one counter to find another split** (R67).
- **"Expanded form first, easy bonds before odd ones"** (R68), beyond the guard that a double is never the first question of a stage.
- **The child moving the part themselves** (R33, R34): the child taps and the app moves the group.
- **"Show me" and "How do you know?"** (R17, R18).
- **The fast stage's second showing, "look again", and a replay counted as help** (R117, decided 2026-11-19). "Look again" is for practice and warm-up questions; it is not offered on a delayed check or a placement question (decided 2026-11-20; after a miss there, see "After a wrong answer" below). Today the split picture comes back after a right answer (in the celebration) and after a helped wrong first try, and stays; after a wrong answer on a delayed check or placement nothing is shown; the child cannot ask to see the flash again, and nothing records a replay. Work to do: [fidelity](../fidelity/README.md) change 16.
- **Mixed equation formats, and "is the same as" for a written equation read aloud** (R20, decided 2026-11-19; its wording decided 2026-11-20: follow him): the missing stage writes only 2 + ☐ = 5 and 2 + 3 = ☐. The formats stay the main work: total-first, both-sides and true or false equations. Whenever a line reads a written equation aloud, the equal sign is said "is the same as"; "is" and "makes" stay for lines that only work something out. Lines said today while their equation is on screen ([present.ts](../../src/games/bond-builder/present.ts)): the celebration, the card 2 + 3 = 5 said "2 and 3 make 5." (lines 183 and 205; a join, 243 and 257), and the answer said after a wrong fix at the missing stage, "It's 3. 2 and 3 make 5." over 2 + ☐ = 5 (lines 202 and 255). Said with no equation of their own on screen: the same answer at the other stages, where only the bond is written, and "Two groups of 3 is 6." (line 183), which the card does not write. Not decided, and open: which of these lines count as reading an equation aloud, and so change; it is to be agreed with the owner when fidelity change 15 is built (among the cases noticed: answers said over a written question at the missing stage). Work to do: fidelity change 15.
- **After a wrong answer, the model and a second try** (R177, decided 2026-11-19): a practice or warm-up question already does it (the model comes into view with "Let's look together", and the question is asked again). **Decided 2026-11-20** for delayed checks and placement questions (R117, R177; [ADR 0002](../adr/0002-mastery-accuracy-window-plus-delayed-checks.md) as clarified that day: "unhelped" means no help before the answer is recorded): on a delayed check the answer is recorded first, with no hint, no "look again" and no second try, so nothing is shown again before the answer is recorded; after a miss the model (for a flashed split, the picture) is then shown, and the miss stands. A placement question stays as it is: nothing is shown after a miss. Today a delayed check or a placement question, after a wrong answer, says "Next one." with the picture as it was asked (a flashed split stays hidden) and no second try, so placement already does what was decided. After a right answer on a delayed check the game today shows the celebration, with the model, as after any right answer ([present.ts](../../src/games/bond-builder/present.ts) line 203; `src/session/runner.ts` line 192); the decision does not change that. Work to do: show the model after a missed delayed check (fidelity changes 16 and 24).

Decided 2026-11-19, not a difference: **answers untimed** (R178) and **counting on never blocked** (R179). Nothing times an answer (response times are recorded but used by nothing), and nothing checks how an answer was found (nothing to build: fidelity change 20). R180 does not bear on this game: in kindergarten only the splits within 5 flash (`k-split-to-5`); the skills of 6 to 10 have no fast stage and open only after `k-see-6-to-10`.

## Sources

Labels follow [README.md](README.md). Nothing here is cited more strongly than in [design.md §7](../design.md#7-evidence-and-its-limits).

| Choice | Source | How it was checked |
| --- | --- | --- |
| Number ranges within the grade caps; speed only within 5 (K) and 10 (grade 1) | CCSS K.OA.5, 1.OA.6, 2.OA.2 | **secondary summary** |
| Stages fade from counters to blank frame to numerals to a missing part | Concreteness fading, Fyfe et al. 2014 | **abstract only** |
| The question screen shows the child's world behind the picture, still and softened under a wash (owner's decision, 2026-11-12, [app.md](../app/56-a-soft-world-behind-the-question.md) Interpretation 56). **His material is silent on backgrounds and decoration** (what it says is about what counters look like: [fidelity record](../fidelity/README.md) section 17). The picture and the maths stay plain and nothing on the question screen moves but the group being carried. The earlier line "No decoration or animation on the question" is kept only for the picture | Owner decision; for the plain picture, Hirsh-Pasek et al. 2015 and Meyer et al. 2021 | **judgement** (the owner's); **abstract only** / **snippet only** |
| Delayed checks on later days | Spacing meta-analysis (g = 0.28, 27 studies) | **snippet only**; age range not seen |
| Part-part-total in structured rows; groups, not ones; predict, then check | A practitioner's public teaching (design.md §8), read only to inform sequencing | **judgement** |
| Predict, then check, at age 5 | No source found. Whether it works for a five-year-old is unproven; it has not been watched in this game | **judgement** |
| A five-year-old can answer a missing part to 10 without counting by ones | Owner report, one sitting, 2026-11-10/11, throwaway Flash frame prototype: the five-year-old answered "how many more make 10" correctly 11 of 12 times without pointing or counting aloud, more slowly than "how many". It is one child, one sitting, a different game, and it says nothing about predict-then-check | **observed** |
| Untimed tap to split; the whole shown and named before it is split | None | **judgement** |
| Equal groups said as "two groups of 3", without notation | design.md §2 | **judgement** |
| The numerals picture: the total above, the parts below, joined by lines | The standard joined bond he uses (rules R52 to R54, ADR 0010); one bond at a time, no worksheet page copied | **full text read** (rules.md) |
| The words of every question, the labels, two parts to the total first | His wording and order (rules R5 to R8, R14, R55, R103 to R105) | **full text read** (rules.md); the order is inferred |
| Celebration length, cover look, how a 0 part is shown and said | None | **judgement** |
| A quick repeat tap on the same key, right after a wrong first try, does not answer the fix; another key does | None; a guard against an accidental double tap, not a time limit on answers | **judgement** |

No play has been watched with Bond builder itself, so nothing about this game is **observed** yet.
