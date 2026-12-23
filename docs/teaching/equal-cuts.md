# Equal cuts

A fruit bar, a cake or a pizza to cut into 2, 3 or 4 equal parts. The child makes the cuts, moves them until the parts look equal, checks, then says what each part is called. Code: `src/games/equal-cuts/`, the maths and drawing of the cuts `src/pictures/cuts.ts` and `cuts-render.ts`. Shared notes and the rule for this page: [README.md](README.md). Words in **bold** are defined in [CONTEXT.md](../../CONTEXT.md).

**No child has played it.** Everything not marked "owner" below is the builder's judgement, to be tuned by watching the children.

## The owner's choices

- **2026-12-23**: asked whether the next game had anything to do with fractions, and said yes to playable prototypes. Three were made outside the repository: Equal cuts, Paint the part and Bigger piece. The owner picked **Equal cuts**, by that name: "the child cuts treats into equal parts, then names the parts".
- That puts fractions ahead of the grade 2 number work of [grade-2-skill-map.md](grade-2-skill-map.md).
- **The tile's colour is not chosen yet.** Cherry red `#9c0c26` is built; chocolate brown `#6b3a1e` and pale blue `#a8ccfc` were the other two shown.

## What changed from the prototype, and why

- **The help says one thing for every miss.** The prototype named the miss ("That makes 3 parts. We want 2."). The app's spoken lines come from the question and the phase, not from what is on the page, so the picture shows which miss it was: the parts numbered, or the biggest and smallest coloured.
- **No friends to share with.** A game cannot read the child's theme (`src/boundaries.test.ts`), so the world's creatures do not wait for a piece.
- **Each name key has a picture, and the question says the three names in the keys' order**, for a child who does not read yet.
- **Near a guide dot, a cut lands on the dot.** The dots come only after a miss.

## Skills and stages it views

| Skill | Grade | Shape | Parts | Opens after |
| --- | --- | --- | --- | --- |
| `k-cut-bars` | K | a fruit bar | 2, 4, 3 | `k-split-to-5` |
| `k-cut-squares` | K | a cake | 2, 4, 3 | `k-cut-bars` |
| `g1-cut-circles` | 1 | a pizza | 2, 4, 3 | `k-cut-squares` |

- **Bars, then squares, then circles** is his order. Circles are placed in grade 1 because they are the hardest to cut; his kindergarten unit has them too (judgement).
- **Three sizes of each shape**, so a third is a third of this shape and never one fixed length.
- **One stage** (`counters`): the shape is always there to cut, so there is no picture to fade. No speed stage.
- A child in grade 1 meets the two kindergarten skills as the usual quick questions first.

## What the child does, and why

| Part | What the child sees and hears | Answer | Why |
| --- | --- | --- | --- |
| **1. Cut it** | "Can you cut the fruit bar into 3 equal parts?", with "3 equal parts" written over it. A tap cuts; a line can be dragged; Undo takes the last away; Turn makes a square's next cut go across. | Check | Making equal parts is what the unit is about. Nothing on the screen can be guessed between. |
| **2. Name it** | The parts move apart, cut as the child cut them. "Is each part 1 half or 1 third or 1 fourth?" | One of three keys, always the same three in the same order | The name of the part is the unit: 1 third, as 1 dog. |

- **How close is equal.** Each part must be within 16% of its equal share (`EQUAL_WITHIN`); the cuts are then made exact. The number is a guess at what a child's finger and eye can do. A cross is held to the same size of part, so both its lines must be nearer the middle than a single halving line need be.
- **A line dropped on top of another** goes when it is let go, so the parts counted are the parts seen.
- **A pizza's halves cannot come out unequal**: every cut runs through the middle. For those questions the first part asks only for the right number of cuts; the name still has to be right for the answer to count.
- **A square's fourths** may be a cross or four strips, either way. **A circle** is cut right through its middle for halves and fourths, and from its middle for thirds.
- Up to five cuts can be made, so a child can make too many and see it.
- The page holds no answer: Check carries what the child's own lines make, and the name keys are the same for every question (tested). Answers are untimed.

### After a wrong first try (practice and warm-up)

No buzzer, no "wrong" (R177).

- **A miss in the cutting**: "Let's look together. Equal parts are all the same size.", and the question again. The child's lines stay. With another number of parts, each part is numbered; with the right number but not equal, the biggest are green and the smallest blue, until a line moves. Blue dots on the edge show where equal parts end. A second miss: "3 equal parts.", cut by the game.
- **A miss in the name**: "Let's look together. Count the equal parts. 3 equal parts.", and the question again. A second miss: "Each part is 1 third."
- Only the first try counts toward mastery. Delayed checks and placement give no help, as in every game.

### The end

"3 equal parts. Each part is 1 third.", with "1 third" on the card.

## Following his teaching (ADR 0010)

| What he says or shows | What we do | Source, label |
| --- | --- | --- |
| Equal parts of a bar, then squares, then circles | The same, one skill each | TG K U12, G1 U7; notes read |
| Halves, then fourths, then thirds, the hardest | All three in each skill, drawn at random | the same; **differs** |
| Dots first, then a line through each | The dots are help after a miss | the same; **differs**: ours asks the child to try by eye first |
| "The name of the fraction is the unit": 1 third, 2 thirds, 3 thirds | "Each part is 1 third." Counting the parts by name is not said | the same; **differs** |
| Parts named on ready-drawn shapes, then drawn | Cut first, then name what was cut | the same; **differs** |
| Words before the written fraction | Words only | the same |
| Any equal parts are right, diagonal cuts and triangles too | Straight cuts across and down only | the same; **differs** |
| "Whole" for the shape | Never said: the shape is named. The app keeps to "total" elsewhere and mixes in no second word (R7) | rule book |

**Not built**, each for the owner:

- Telling equal from unequal parts before cutting (his first step in both grades).
- More than one part (3 fourths), the part left over, the written fraction, and comparing 1 half with 1 third.
- Halves first, then fourths, then thirds, as separate steps.

## Open decisions for the owner

1. **Whether finishing grade 1 should wait for circles.** As built it does, following the owner's choice for Story boxes.
2. **Whether equal or not equal should come first**, as he has it.
3. **How close counts as equal**, once the children have tried it.
4. **Whether a pizza's halves need a cut that can miss**, such as a line that need not pass through the middle.
5. **The mastery creatures come round a fourth time** for the 37th to 39th skill mastered ([app.md](../app.md), Rules, "Rewards").
