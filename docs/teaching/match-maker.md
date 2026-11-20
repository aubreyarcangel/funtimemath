# Match maker

Two numbers, each as one strip of boxes, one strip over the other, box over box. The child says whether they are the same, or taps the one with more (or fewer); then says how many more (or fewer). Code: [src/games/match-maker/](../../src/games/match-maker/), the picture [src/pictures/compare.ts](../../src/pictures/compare.ts). Shared notes and the rule for this page: [README.md](README.md). Words in **bold** are defined in [CONTEXT.md](../../CONTEXT.md). Issue [#14](https://github.com/aubreyarcangel/funtimemath/issues/14).

## The owner's choices

- **2026-11-11** (issue #14): a new small game, not part of Flash frame, because "how many more" already means "how many more make 10" there. Option C of the picture options (local branch `proto/new-skills`): two frames stacked box over box, a tap on a picture or the same key, then the number pad. Kindergarten within 10, grade 1 within 20 (our judgement); grade 1 draws each number on two ten frames. Help after a wrong first try: a line joins each counter to the one beneath it, a ring goes round each extra, and the question is asked again. Spoken lines written fresh, saying "more" and "fewer", never "less", "add" or "plus".
- **2026-11-12**: the name **Match maker** is accepted. After an independent review the owner delegated these decisions to the orchestrator, recorded here with their sources:
  1. **His order of questions.** The first question leads with "same" (KE: "are they the same? ... How are they different? More fewer ... how many more?"; R90): "Are they the same? Or does one have more?"
  2. **"Fewer" is asked too.** KE asks "are there fewer squares or circles?" and the grade 1 sheet asks which has fewer and how many fewer (G1 `02ww11.pdf` p.5); never asking it would be a difference we do not want (R15). About half the questions ask "Are they the same? Or does one have fewer?", then "How many fewer on the top?"; the celebration leads with the form asked.
  3. **The help model's picture** on ten frames was unreadable (a line ran straight through the second row of its own frame, so a column read as one chain). Three options were drawn for the owner (local branch `proto/match-maker-help`).
  4. **A full ten is one colour on both rows.** In the comparing picture, where each number has two frames, a full first frame is a ten (tens colour) on both rows, so 10 over 14 matches a ten to a ten. Other games' pictures are unchanged (tested).
  5. **Honest labels**, below.
- **2026-11-12, the owner's choice of picture: option B, one strip per number**, for the question and the help alike, so the picture never changes shape within a question. Each number is one row of boxes with a gap after every five (and a wider gap after ten), the two strips one above the other, boxes aligned column for column, so every matching line drops straight down across the gap between the strips and touches no other counter; rings go round the extras; empty boxes stay in view. What in his material supports it: his comparing sheets draw each amount as one row, the rows aligned one over the other (K `02ww10.pdf` p.5, G1 `02ww11.pdf` p.5), and the grade 1 sheet marks five with a dashed line, as the gap after five did here (since the next choice, a little space and a light dashed divider). **This game departs on purpose from the two-by-five ten frame used everywhere else** (rules R38 to R40, R63): two rows of five become one row of ten, five marked inside it, so the one-to-one matching is readable. Anchoring at five stays (the mark at five; R40, R44); seeing a ten as one 2 × 5 block does not, in this game only.
- **2026-11-12, later the same day: option D with the shorter line.** The owner reported that in the built picture it was not clear the child compares the top strip against the bottom one: each five was its own outlined board, and the gap between two fives (30 units, a box being 100) was nearly the gap between the two strips (40), so ten over ten read as a 2 × 2 grid of four frames; and the two tap halves of the panel were invisible. Shown picture options (made from the real screens on branch `claude/zealous-allen-n2jal9`, `prototypes/match-maker-rows/`, throwaway), the owner chose **option D with the shorter line** and accepted this rule for the picture: *each number is one unbroken shape, and what separates the two numbers is always clearly stronger than anything that marks five or ten inside a number.* Built ([compare.ts](../../src/pictures/compare.ts), [styles.css](../../src/app/styles.css); measured in [app.md](../app/60-match-makers-picture-one-shape-per-number.md), Interpretation 60):
  1. **One board per number**: one outline round the whole strip (5, 10 or 20 boxes), never broken.
  2. **Five is marked inside the outline**: a little extra space after the fifth box (14 units beyond the 16 between neighbouring wells) and a light dashed divider that does not touch the outline. In a strip of 20 the fives at 5 and 15 are marked the same way, drawn heavier (that picture is drawn at about half the scale).
  3. **Ten, in a strip of 20 only**: more extra space than at five (34 units) and one heavier dashed line in the frame's ink, with flat dash ends, that runs straight down through both strips and the gap between them and ends just outside the strips' outlines, 8 units beyond their ink (the shorter line; option D as first drawn ran it out to the lanes' edges). It starts and ends on a whole dash. There is no other mark at ten.
  4. **The gap between the two strips is at least twice the widest gap inside a strip**, for every strip length (tested, outline ink to outline ink): 40 units within 5 (the prototype had 44; 40 keeps the picture exactly as tall as before, so the counters within 5, sized by height in portrait, do not shrink), 64 within 10, 104 within 20.
  5. **Lanes**: inside each tap half of the panel its own softly tinted rounded band (`#e8eef9`) is drawn behind its strip, the same for both, with a white band between them, so the two halves can be seen. The whole half still answers, the margin and the white band included, as before the lanes. The lanes stay drawn the same in the second part, when the halves no longer answer, so nothing on the panel changes (tested for the halves, their lanes, the panel and the drawing: no rule of the stylesheet, in any at-rule, lands on them in one state of a question and not another; whether a rule that depends only on screen size leaves the look unchanged is not tested: [app.md](../app/60-match-makers-picture-one-shape-per-number.md), Interpretation 60).
  Unchanged: boxes column over column, the counters' colours (a full first ten in the tens colour on both strips of 20), the help model's lines and rings, the "=" key, the spoken lines and the engine. The line at ten, the dividers and the lanes are the same whatever the numbers (tested: the page with the counters taken out is the same markup for every pair, for every skill, in both parts, with either word, and with the help drawn).
  What his material shows, checked by opening both comparing sheets (K `02ww10.pdf` p.5, G1 `02ww11.pdf` p.5): each amount is drawn as one continuous row, the rows one above another and left-aligned; the grade 1 sheet has dashed vertical lines that run down through all its rows, the first one after the fifth picture. One unbroken row per number follows that; the dashed mark at five follows the grade 1 sheet's dashed line after the fifth. **The lanes are ours** (his sheets have no lanes or tints), and so is the line at ten (whether his sheet marks ten is not claimed here); both are differences for the owner, below.

## Skills and stages it views

| Skill | Grade | Picture (each number) | Facts | Stages |
| --- | --- | --- | --- | --- |
| `k-compare-to-5` | K | a strip of 5 (the five frame, already one row) | both 1 to 5 | counters |
| `k-compare-to-10` | K | a strip of 10 in one board, five marked inside it (a little space, a light dashed divider) | the larger 6 to 10 | counters |
| `g1-compare-to-20` | 1 | a strip of 20 in one board, fives at 5 and 15 marked the same way, ten by more space and one heavier dashed line down through both strips | the larger 11 to 20 | counters |

**Within 20, one long strip** (judgement): two strips of ten side by side on one line would be the same picture with a different gap, so the choice is only how ten is marked. Since the owner's choice of option D (above) the strip is one board; ten has more extra space than five (34 against 14 units beyond the 16 between neighbouring wells, a box being 100) and one heavier dashed line that runs down through both strips and the gap between them, so the tens read as tens without breaking either number's outline, and every box stays in one row so the lines drop straight. At 744 × 1133, the narrowest size, the counters are about 23 px across (see [app.md](../app/60-match-makers-picture-one-shape-per-number.md), Interpretation 60): small, but each sits alone in its box and is read in fives; within 20 is a grade 1 skill (Sparkle, seven), and a five-year-old meets at most a strip of ten (about 47 px counters at that size). A full first ten is in the tens colour on both strips when the strip holds 20, so 10 over 14 is a ten over a ten.

- Every unequal pair comes both ways round, and the two are at most 5 apart (`COMPARE_MOST_APART`; judgement: the extras are then seen at a glance, R64). The smaller is never 0.
- Every pair, same pairs too, is asked once with "more" and once with "fewer", so the word never tells whether they are the same and half the questions ask "fewer" (tested through the real planner: 35% to 65%).
- About one question in five is a same pair (judgement): his first question is "are they the same?", so the same key has to be a real answer (tested through the planner: 12% to 30%).
- **Prerequisites** (judgement; his workshops place comparing only in "K and one", R97; since 2026-11-19 his kindergarten guide is known to compare from its numbers-to-5 unit on, in picture graphs and the parts of a five frame, TG K U2, K U3, R15): within 5 after seeing 1 to 5 passes counters; within 10 after within 5 and seeing 6 to 10; within 20 after within 10 and seeing to 20. Within 5 before within 10 is R92. So Match maker opens for Rex with Bond builder.
- **Grade 1 placement**: the two kindergarten skills are placed like every kindergarten skill. With no missing stage, a passed placement's three delayed checks run on counters (`placementTrackStage`). A failed placement opens the skill once its prerequisites are met ([engine.md](../engine.md), Interpretations 39 and 41).

### Stages: counters only

The counters stage has his support: both numbers in view (R48), matched one to one with the extras circled (R51, K `02ww10.pdf` p.5), and his order of questions (R90). The other stages are left out:

- **blank** (picture both numbers): nothing in his material compares two numbers held only in the mind.
- **numerals**: KE asks "What's the difference between eight and seven?" once, aloud; not enough to stage it.
- **missing**: a written form such as `4 + ☐ = 7` would tie "more" to adding (R142).

A skill with only counters is mastered when counters passes its gate and its three delayed checks.

## What the child does, and why

| Part | What the child sees and hears | Answer | Why |
| --- | --- | --- | --- |
| **1. The same, or which has more (or fewer)** | Both numbers in one panel, one above the other, box over box, each strip on its own tinted lane; the same key (=) beside it (under it in portrait). "Are they the same? Or does one have more?" (or "fewer") | Tap the same key, the top lane (the top half of the panel) or the bottom lane. | His first two questions (R90). Both stay in view (R48). |
| **2. How many** (not asked when the same) | The same panel. The number pad appears in its kept place. "How many more on the bottom?" (or "How many fewer on the top?") | The number, on a pad from 0 to as many as one number's frames hold (5, 10 or 20). | His third question (R90). |

Choices (judgement):

- **The second question names the row** ("on the top", "on the bottom"; R16). It is asked only after the first part was answered right (first try or fix) or shown, so it gives nothing away, and it keeps "more" and "fewer" attached to a row of counters, not to an operation (R142).
- **The first question is the same words for every pair**, whichever row has more and when they are the same (tested), so it gives nothing away.
- **The page holds no answer.** Each target sends one fixed value whatever the question (`COMPARE_CHOICE`); the whole rendered question, with the counters taken out, is the same markup for every pair, in both parts and with either word (tested; an attribute naming the larger row makes the test fail). No stage hides the picture.
- **Nothing moves.** The panel has one size and place in every state; the help's lines and rings are drawn into it in place; the pad's place is kept from the start (tested, and measured in a browser).

### After a wrong first try (practice and warm-up)

As in the app's other games: no buzzer, no "wrong". The **help model** appears in the same strips: a line drops from each counter to the one straight beneath it and a ring goes round each extra (R51; the ring is the frame's ink, never the ones colour's "how many more make 10" outline). The question is asked again after "Let's look together. Match them up."

- **A wrong first part**: the model appears, the first question is asked again, and the three targets still answer. A right fix goes on to "how many", asked afresh with the panel as it was, because the rings would give it away (each part has its own help, as in Make-ten mover). A wrong fix shows the answer with the model ("The bottom has more.", "The top has fewer." or "They're the same.") and goes on to "how many" (or ends, for a same pair).
- **A wrong "how many"**: the model appears and the question is asked again. A wrong fix: "It's 3. 7 is 3 more than 4." (or "It's 3. 4 is 3 fewer than 7.").
- Only the first try counts toward mastery.
- **Delayed checks and placement** look and sound exactly like practice until the answer (tested). After a wrong part they move on with "Next one." and nothing matched.

### The celebration

The panel shows the model; the card restates the two numbers, top over bottom, with the extras' count in a ring beside the row that has them; a same pair shows `6 = 6`. Spoken, leading with the form asked: "7 is 3 more than 4. 4 is 3 fewer than 7." or "4 is 3 fewer than 7. 7 is 3 more than 4."; a same pair "They're the same. 6 and 6 are the same." No plus or minus sign.

The session's **off-screen prompt** is the general one ("Tell a grown-up about your game!"), as for Make-ten mover.

## Following his teaching (ADR 0010)

| Rule | What he says or shows | What we do | Source, label |
| --- | --- | --- | --- |
| R48 | Keep both quantities on screen at once | Both numbers in one panel all question long | KE ("the eight and the nine up there at the same time"), BW ("put another 10 frame out"); full text read, plain |
| R90 | "Are they the same? ... How are they different? More fewer ... how many more?" | The first question leads with "same", then "more" (or "fewer"); then how many | KE ("Quantify the difference"); full text read, plain. His first two questions are asked as one (judgement) |
| R15, G1 sheet | "more", "fewer"; say "fewer" on purpose; which has fewer, how many fewer | Half the questions ask "fewer"; never "less" (tested over every fact and path; since 2026-11-19 stricter than R15, which allows "less" with numbers but keeps "fewer" for counted things: [fidelity](../fidelity/README.md) change 21) | KE; G1 `02ww11.pdf` p.5; full text read, plain (KE), shown once (sheet) |
| R51 | Lines one to one, circle the extras | The help model and the celebration draw them | K `02ww10.pdf` p.5 ("Draw a line from each ... Circle the extra ... How many extra"); full text read, shown once. **Difference**: his sheet has the child draw them |
| R142 | Not "more means add", "fewer means subtract" (about word problems) | No line or card puts "more" or "fewer" with adding or taking away; a rule-book test holds every game's lines to it | KE ("not a matter of more means add fewer means subtract"); full text read, plain. **Our extension**: he says it of word problems; we apply it to every spoken line |
| R97 | Start the words more, fewer and how many more in K and one | Both words, in K and grade 1 | SC ("comparison key words ... K and one"); full text read, plain. **Our extension**: asking them on every comparing question |
| R143 | Do not take a guess: "how do you know?" | The row tap is accepted on its own; "how many" follows an unequal pair; nothing follows a same pair | KE ("I never accept a guess"); full text read, plain. **Judgement, not a match**: his remedy is the child saying how they know; ours is the "how many" question |
| R16 | Top and bottom; the maths never depends on "left" or "right"; neither word in kindergarten (decided 2026-11-19) | "on the top", "on the bottom", only once the first part has picked out that row; no line says left or right, in either grade (tested) | SC, PD; full text read, plain; the decision: RS equal sign |
| R41, R92 | Five frame for 1 to 5; within 5 first, then within 10 | A strip of 5 within 5, of 10 within 10, within 5 first | SC, KE; full text read, plain |
| R38 to R40, R63 | A ten frame is two rows of five, top row first; anchor at 5, then 10 | **Departs on purpose** (owner's choice, 2026-11-12): one row per number in one unbroken board, five marked inside it by a little space and a light dashed divider; in a strip of 20, ten by more space and one dashed line down through both strips. Anchoring at five stays | SC, PD; full text read, plain |
| R45, R46 | One colour for tens, another for ones | A full first frame of two is in the tens colour on both rows; on one frame, the ones colour, as everywhere | PD; full text read, plain |

**Differences**, each for the owner:

- **The game draws the matching** that his kindergarten sheet has the child draw (K `02ww10.pdf` p.5: draw a line from each, circle the extras). A step where the child drags to match is an open decision.
- **Each count is not asked first.** His kindergarten sheet asks "How many apples?" and "How many oranges?" before matching (K `02ww10.pdf` p.5), and KE does too, of a picture-graph page ("how many hexagons, how many squares, how many circles?", then more and fewer, then "quantify the difference"); the grade 1 sheet does not. Asking the counts first is an open decision.
- **Strips of boxes, not rows of pictures.** His sheets draw rows of fruit, one row per amount, aligned; ours draws a strip of boxes per number, aligned the same way (the owner's choice), with counters in boxes rather than pictures.
- **Not the two-by-five ten frame** of every other game (R38 to R40), on purpose, so the matching lines drop straight (above).
- **The lanes** (owner's choice of option D, 2026-11-12; ours, judgement): each strip sits on its own softly tinted band, drawn inside the tap half of the panel; the half itself, the whole transparent half, is what answers. His sheets have no lanes or tints; they are there so a child sees two things to tap and compare.
- **The line at ten** in a strip of 20 (ours, judgement): one dashed line down through both strips. His grade 1 sheet has dashed lines down through all its rows, the first after the fifth picture; ours marks five inside each strip instead and runs a line through both strips only at ten.
- **The same key "=".** He shows no such key; using "=" with a five-year-old is ours. How the same-pair card stands against R20 is below.

- **The word "extra".** His kindergarten sheet asks "How many extra oranges?" after matching (K `02ww10.pdf` p.5; R15 records "extra" as shown once). Ours asks "How many more on the bottom?" and says "more" and "fewer" only. Open decision.

Decided for every game on 2026-11-19 ([ADR 0010](../adr/0010-his-teaching-is-the-reference.md) as amended; [rules](rules.md) R177 to R179):

- **After a wrong answer, the model and a second try** (R177): a practice or warm-up question already does it (the lines and rings, then the question again). **Decided 2026-11-20** for delayed checks and placement questions (R117, R177; [ADR 0002](../adr/0002-mastery-accuracy-window-plus-delayed-checks.md) as clarified that day: "unhelped" means no help before the answer is recorded): on a delayed check the answer is recorded first, with no hint, no "look again" and no second try; after a miss the model (the lines and rings) is then shown, and the miss stands. A placement question stays as it is: nothing is shown after a miss. Today a delayed check or a placement question, after a wrong part, says "Next one." with nothing matched and no second try, so placement already does what was decided. Work to do: show the model after a missed delayed check ([fidelity](../fidelity/README.md) change 24).
- **Answers untimed, no clock or penalty on a question** (R178), and **counting on never blocked** (R179): already so. Nothing times an answer, and nothing checks how a "how many" was found (nothing to build: [fidelity](../fidelity/README.md) change 20).
- **"=" read as "is the same as"** (R20, decided 2026-11-19; its wording decided 2026-11-20: follow him, so whenever a line reads a written equation aloud, the equal sign is said "is the same as"): the only "=" the game writes is a same pair's celebration card, `6 = 6` ([view.ts](../../src/games/match-maker/view.ts) line 29, `celebration`), said "They're the same. 6 and 6 are the same." ([present.ts](../../src/games/match-maker/present.ts) line 118, the `celebrate` case; the lines in [catalogue.ts](../../src/voice/catalogue.ts), `theyAreTheSame`, `bothTheSame`). It never says "makes" or "the answer is". **Open, not decided by the owner:** whether that line counts as reading the equation aloud, and so whether it is reworded; which lines count is to be agreed with the owner when [fidelity](../fidelity/README.md) change 15 is built. A pair that differs is said "7 is 3 more than 4." with no "=" written. No mixed formats arise here: the game writes no other equation.

The other decided rules of that day do not bear on this game: it flashes nothing (R117, R118, R180), draws no bond (R54), and has no make-ten steps or ways to name or choose (R10, R12, R135).

## Open decisions for the owner

1. **A drag-to-match step** where the child draws the matching, as his sheet asks.
2. **Asking each count first**, as his kindergarten sheet does.
3. **The "=" key** for "the same".
4. **The question order as built**: "Are they the same? Or does one have more (fewer)?" as one question with three taps, not two questions.
5. **Stages beyond counters**: none built.
6. **Ranges**: within 5 and within 10 (two kindergarten skills, the split is R92 and judgement), within 20 (grade 1); at most 5 apart.
7. **The mix**: half "fewer", about one in five same pairs.
8. **The tile's colour**: mint `#7cde8d`, the only hues that pass every existing tile colour test beside orange, pink and blue.
9. **Prerequisites** and the place in the teaching order (above).
10. **The word "extra"** (K `02ww10.pdf` p.5: "How many extra oranges?"), in place of "more" in the second question.

Decided for every game on 2026-11-12, not repeated here: highlighting a group before it moves (R49, R131) and help that fits the usual wrong answer (R126), in [make-ten-mover.md](make-ten-mover.md), "Owner decisions, 2026-11-12, on the fidelity audit".
