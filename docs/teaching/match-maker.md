# Match maker

Two numbers, one above the other, box over box. The child says whether they are the same, or taps the one with more (or fewer); then says how many more (or fewer). Code: [src/games/match-maker/](../../src/games/match-maker/), the picture [src/pictures/compare.ts](../../src/pictures/compare.ts). Shared notes and the rule for this page: [README.md](README.md). Words in **bold** are defined in [CONTEXT.md](../../CONTEXT.md). Issue [#14](https://github.com/aubreyarcangel/funtimemath/issues/14).

## The owner's choices

- **2026-11-11** (issue #14): a new small game, not part of Flash frame, because "how many more" already means "how many more make 10" there. Option C of the picture options (local branch `proto/new-skills`): two frames stacked box over box, a tap on a picture or the same key, then the number pad. Kindergarten within 10, grade 1 within 20 (our judgement); grade 1 draws each number on two ten frames. Help after a wrong first try: a line joins each counter to the one beneath it, a ring goes round each extra, and the question is asked again. Spoken lines written fresh, saying "more" and "fewer", never "less", "add" or "plus".
- **2026-11-12**: the name **Match maker** is accepted. After an independent review the owner delegated these decisions to the orchestrator, recorded here with their sources:
  1. **His order of questions.** The first question leads with "same" (KE: "are they the same? ... How are they different? More fewer ... how many more?"; R90): "Are they the same? Or does one have more?"
  2. **"Fewer" is asked too.** KE asks "are there fewer squares or circles?" and the grade 1 sheet asks which has fewer and how many fewer (G1 `02ww11.pdf` p.5); never asking it would be a difference we do not want (R15). About half the questions ask "Are they the same? Or does one have fewer?", then "How many fewer on the top?"; the celebration leads with the form asked.
  3. **The help model's picture** on ten frames is unreadable (a line runs straight through the second row of its own frame, so a column reads as one chain). It is not changed silently: three options are drawn for the owner (below, "Open decisions"); the built help is unchanged until then.
  4. **A full ten is one colour on both rows.** In the comparing picture, where each number has two frames, a full first frame is a ten (tens colour) on both rows, so 10 over 14 matches a ten to a ten. Other games' pictures are unchanged (tested).
  5. **Honest labels**, below.

## Skills and stages it views

| Skill | Grade | Picture (each number) | Facts | Stages |
| --- | --- | --- | --- | --- |
| `k-compare-to-5` | K | **five frame** | both 1 to 5 | counters |
| `k-compare-to-10` | K | **ten frame** | the larger 6 to 10 | counters |
| `g1-compare-to-20` | 1 | two ten frames | the larger 11 to 20 | counters |

- Every unequal pair comes both ways round, and the two are at most 5 apart (`COMPARE_MOST_APART`; judgement: the extras are then seen at a glance, R64). The smaller is never 0.
- Every pair, same pairs too, is asked once with "more" and once with "fewer", so the word never tells whether they are the same and half the questions ask "fewer" (tested through the real planner: 35% to 65%).
- About one question in five is a same pair (judgement): his first question is "are they the same?", so the same key has to be a real answer (tested through the planner: 12% to 30%).
- **Prerequisites** (judgement; his material places comparing only in "K and one", R97): within 5 after seeing 1 to 5 passes counters; within 10 after within 5 and seeing 6 to 10; within 20 after within 10 and seeing to 20. Within 5 before within 10 is R92. So Match maker opens for Rex with Bond builder.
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
| **1. The same, or which has more (or fewer)** | Both numbers in one panel, one above the other, box over box; the same key (=) beside it (under it in portrait). "Are they the same? Or does one have more?" (or "fewer") | Tap the same key, the top half of the panel or the bottom half. | His first two questions (R90). Both stay in view (R48). |
| **2. How many** (not asked when the same) | The same panel. The number pad appears in its kept place. "How many more on the bottom?" (or "How many fewer on the top?") | The number, on a pad from 0 to as many as one number's frames hold (5, 10 or 20). | His third question (R90). |

Choices (judgement):

- **The second question names the row** ("on the top", "on the bottom"; R16). It is asked only after the first part was answered right (first try or fix) or shown, so it gives nothing away, and it keeps "more" and "fewer" attached to a row of counters, not to an operation (R142).
- **The first question is the same words for every pair**, whichever row has more and when they are the same (tested), so it gives nothing away.
- **The page holds no answer.** Each target sends one fixed value whatever the question (`COMPARE_CHOICE`); the whole rendered question, with the counters taken out, is the same markup for every pair, in both parts and with either word (tested; an attribute naming the larger row makes the test fail). No stage hides the picture.
- **Nothing moves.** The panel has one size and place in every state; the help's lines and rings are drawn into it in place; the pad's place is kept from the start (tested, and measured in a browser).

### After a wrong first try (practice and warm-up)

As in the app's other games: no buzzer, no "wrong". The **help model** appears in the same panel: a line joins each counter to the one beneath it and a ring goes round each extra (R51; the ring is the frame's ink, never the ones colour's "how many more make 10" outline). The question is asked again after "Let's look together. Match them up."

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
| R15, G1 sheet | "more", "fewer"; say "fewer" on purpose; which has fewer, how many fewer | Half the questions ask "fewer"; never "less" (tested over every fact and path) | KE; G1 `02ww11.pdf` p.5; full text read, plain (KE), shown once (sheet) |
| R51 | Lines one to one, circle the extras | The help model and the celebration draw them | K `02ww10.pdf` p.5 ("Draw a line from each ... Circle the extra ... How many extra"); full text read, shown once. **Difference**: his sheet has the child draw them |
| R142 | Not "more means add", "fewer means subtract" (about word problems) | No line or card puts "more" or "fewer" with adding or taking away; a rule-book test holds every game's lines to it | KE ("not a matter of more means add fewer means subtract"); full text read, plain. **Our extension**: he says it of word problems; we apply it to every spoken line |
| R97 | Start the words more, fewer and how many more in K and one | Both words, in K and grade 1 | SC ("comparison key words ... K and one"); full text read, plain. **Our extension**: asking them on every comparing question |
| R143 | Do not take a guess: "how do you know?" | The row tap is accepted on its own; "how many" follows an unequal pair; nothing follows a same pair | KE ("I never accept a guess"); full text read, plain. **Judgement, not a match**: his remedy is the child saying how they know; ours is the "how many" question |
| R16 | Top and bottom, not left and right | "on the top", "on the bottom" | SC, PD; full text read, plain |
| R41, R92 | Five frame for 1 to 5; within 5 first, then within 10 | Five frames within 5, ten frames within 10, within 5 first | SC, KE; full text read, plain |
| R45, R46 | One colour for tens, another for ones | A full first frame of two is in the tens colour on both rows; on one frame, the ones colour, as everywhere | PD; full text read, plain |

**Differences**, each for the owner:

- **The game draws the matching** that his kindergarten sheet has the child draw (K `02ww10.pdf` p.5: draw a line from each, circle the extras). A step where the child drags to match is an open decision.
- **Each count is not asked first.** Only his kindergarten sheet asks "How many apples?" and "How many oranges?" before matching; the grade 1 sheet does not. Asking the counts first is an open decision.
- **Frames, not rows of pictures.** His sheets draw rows of fruit; ours draws frames box over box (the owner's choice). He also says "side by side" for two ten frames (BW; rules Q1).
- **The same key "=".** He shows no such key; using "=" with a five-year-old is ours. R20 reads "=" as "is the same as", which the same-pair card follows.

## Open decisions for the owner

1. **The help model's picture** on ten frames and two ten frames. Options on the local branch `proto/match-maker-help` (`prototypes/match-maker-help/index.html`): A, lines bent into the gaps beside the columns, so no line runs behind a counter (keeps the ten frame; busy on two frames); B, one strip per number with a gap after five, so every line drops straight down (his sheets' aligned rows and the grade 1 sheet's mark at five; leaves the 2 × 5 ten frame of R38 to R40 for this game, and halves the counters on two frames); C, frames closer, matched counters faded and extras ringed, no lines (rings are his; the fading is not; drops his lines). The built help is unchanged until then.
2. **A drag-to-match step** where the child draws the matching, as his sheet asks.
3. **Asking each count first**, as his kindergarten sheet does.
4. **The "=" key** for "the same".
5. **The question order as built**: "Are they the same? Or does one have more (fewer)?" as one question with three taps, not two questions.
6. **Stages beyond counters**: none built.
7. **Ranges**: within 5 and within 10 (two kindergarten skills, the split is R92 and judgement), within 20 (grade 1); at most 5 apart.
8. **The mix**: half "fewer", about one in five same pairs.
9. **The tile's colour**: mint `#7cde8d`, the only hues that pass every existing tile colour test beside orange, pink and blue.
10. **Prerequisites** and the place in the teaching order (above).
