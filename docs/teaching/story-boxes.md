# Story boxes

A story told a sentence at a time. Each number in it goes in the total box or a part box, then the child works out the number the story does not give. Code: `src/games/story-boxes/`, the counters `src/pictures/story-counters.ts`, the stories' words `storyLines` in `src/voice/catalogue.ts`. Shared notes and the rule for this page: [README.md](README.md). Words in **bold** are defined in [CONTEXT.md](../../CONTEXT.md).

**No child has played it.** Everything not marked "owner" below is the builder's judgement, to be tuned by watching the children.

## The owner's choices

- **2026-12-21**: asked for the next game to be proposed from his teaching, with prototypes first. Three playable prototypes of story problems were made outside the repository: Story boxes, Act it out and Picture pick. The owner picked **Story boxes**, by that name.
- That puts story problems ahead of the grade 2 number work, which the order of 2026-11-21 ([grade-2-skill-map.md](grade-2-skill-map.md)) had first, and gives grade 1 three new skills, where that order placed them in grade 2.
- **2026-12-21**, the tile's colour, from a picture of two options on the real tiles (A midnight blue, B dark berry): **midnight blue**, `#1c2c5a`.

## What changed from the prototype, and why

- **A tap, not a drag or a tap.** The prototype took both. Every other answer in the app is a tap, and the pad guard serves taps.
- **Both kinds of box always answer, full ones too.** In the prototype a full box stopped answering, so the last number had only one place to go and could not be got wrong.
- **The stories are the same in both worlds** (ducks, birds, shells, flowers). A game cannot read the child's theme (`src/boundaries.test.ts`), so there are no dinosaurs or unicorns in them.

## Skills and stages it views

| Skill | Grade | Stories | Missing | Numbers | Stages |
| --- | --- | --- | --- | --- | --- |
| `k-story-to-5` | K | some come, some leave, two groups together | the end | totals 2 to 5 | counters, numerals |
| `k-story-to-10` | K | the same | the end | totals 6 to 10 | counters, numerals |
| `g1-story-to-20` | 1 | the same | the end | across ten, totals 11 to 18 | counters, numerals |
| `g1-story-change` | 1 | some come, some leave | how many came or left | as above | counters, numerals |
| `g1-story-start` | 1 | some come, some leave | how many at first | as above | counters, numerals |

- **The order is his**: the result unknown first, then the change, then the start (R103). A problem gets harder by where the unknown sits, not by bigger numbers (R106).
- **Counters**: every number placed, and the number being placed, has its counters. **Numerals**: numbers alone; the counters come with the help and at the end. No blank stage (an empty frame has no place in his box diagram) and no missing stage (the missing number is the question already). No speed stage.
- **Prerequisites** (judgement, from his order: his stories come after the operation they use): within 5 after `k-split-to-5`; within 10 after that and `k-split-to-10`; within 20 after that and `g1-subtract-across-10`; then the change, then the start.

## What the child does, and why

| Part | What the child sees and hears | Answer | Why |
| --- | --- | --- | --- |
| **1 to 3. Part or total** | The next sentence appears and is read: "9 birds are in the tree. Is 9 a part, or the total?" The number waits on a gold tile. For the number the story does not give: "Some more birds come. Is that a part, or the total?", and the tile shows "?". | A tap on the total box or on the two part boxes, which are one target. | His routine: at each line ask whether the number is a part or the total, and put it in the diagram, with "?" for the unknown. |
| **4. The missing number** | The story's question: "How many birds came?" The three boxes are full, one with "?". | The number pad (0 to 5, 0 to 10 or 0 to 20). | The diagram shows what is asked for: the total, or the other part. |

- The total box is as wide as the two part boxes together and stands over them (R147: a total is never drawn smaller than its parts).
- Nothing is picked out for the child in the wording. No line ties "more" to adding or "left" to taking away (R142): "more" is said only of who comes.
- The page holds no answer: the two targets send one fixed value each, whatever the question (tested).
- Nothing moves; every sentence, box and the pad has its room from the start. Answers are untimed (R178).

### After a wrong first try (practice and warm-up)

No buzzer, no "wrong" (R177).

- **A wrong box**: "Let's look together.", the sentence again, "That is only some of them." (or "That is all of them."), and the question again. A second miss: "It's a part." (or "It's the total."), the number in its box, the box edged in gold.
- **A wrong number**: the counters come into the boxes. Where a part is missing, the total's counters show the known part hollow, so the solid ones are the part asked for. A second miss: "It's 5. 14 take away 9 is 5.", with the boxes complete.
- Only the first try counts toward mastery. Delayed checks and placement give no help, as in every game.

### The end

The boxes complete, and the maths written: `9 + 5 = 14` where the total was missing; both `14 − 9 = 5` and `9 + 5 = 14` where a part was, as he has children write both.

## The stories

| Kind | Sentences |
| --- | --- |
| Some come | "9 ducks are on the pond. 5 more ducks come. How many ducks are on the pond now?" |
| Some leave | "14 birds are in the tree. 5 birds fly away. How many birds are left?" |
| Two groups together | "There are 3 red shells. There are 2 blue shells. How many shells are there in all?" |

Which scene a story has comes only from the numbers it gives, so it never hints at the missing one.

## Following his teaching (ADR 0010)

| Rule | What he says or shows | What we do | Source, label |
| --- | --- | --- | --- |
| | Read line by line; for each number ask "part or the total?"; put it in the part, part, total diagram; "?" for the unknown | The same, one sentence at a time | TG K U5, U7, U8; G1 U1 image09 (opened), U6; notes read |
| | Write the subtraction and the addition for a missing part | Both shown at the end | TG K S17; G1 U6; notes read |
| R96, R102, R103, R106 | Within 10 in kindergarten, the result unknown; within 20 in grade 1, then the change, then the start | The same | rule book |
| R142 | Not "more means add" | No such line; "more" comes with every kind of unknown | rule book |
| R55 | "part", "part", "total", with "?" for the unknown | The same labels | rule book |
| R16, R177, R178 | Decided for every game, 2026-11-19 | As above | rule book |

**Differences**, each for the owner:

- **The whole story is not read first.** His routine reads it once for what it is about, then again line by line. Ours goes straight to line by line.
- **No take-apart with both parts unknown** (his fourth kindergarten type): it has many right answers.
- **No learning problems first** ("One part is 1. The other part is 4."), which are Bond builder's questions already.
- **No comparing stories, no three addends, no bars**: his grade 1 unit 6 has them; none is built.
- **The child does not write the equation or answer in a sentence.** The game shows both equations.
- **The start unknown is asked in grade 1**, where he calls it optional (R103).
- **Stories within 20 all cross ten**, so they practise the grade 1 strategies; his include totals under ten.

## Open decisions for the owner

1. **Whether the whole story should be read first**, before the first number is placed.
2. **Whether grade 1 complete should wait for these stories.** As built, "grade 1 complete" now includes the three new skills.
3. **Comparing stories and bars**, as a later step here or as the grade 2 game.
