# Originality check: Make-ten mover

Game: part of one number moves, as one group, to fill a ten; the child names the total (8 + 6 becomes 10 + 4). Four skills: add across 10, subtract across 10 (three ways), how many more to the next ten, add across the next ten. Stages: counters, blank, numerals, missing. How it teaches: [../teaching/make-ten-mover.md](../teaching/make-ten-mover.md). Checked 2026-11-11 against `reference/greg-tang/` (file list and limits in [README.md](README.md)). Paths below are inside that folder.

What ours shows: a ten frame holding the first number, its empty boxes in view, and the second number beside it in a dashed place. The child says how many fill the ten; that group lifts and settles into the boxes, the frame turns the tens colour, and the child names the total. Within 100, each full ten is a small filled ten frame in a row along the top (a wider gap after the fifth) and one normal ten frame holds the ones. Subtracting uses two ten frames side by side, a dashed place for the counters taken, and plain covers. A two-digit total is tapped on a tens row and a ones row. After a right answer an equation strip ("8 + 6 = 14") shows with the character. Code: `src/pictures/make-ten.ts`, `take-across-ten.ts`, `tens-and-ones.ts` and their renderers, `src/games/shared/tens-ones-pad.ts`.

## Name

| His item | Where | Compare | Verdict |
| --- | --- | --- | --- |
| "Shift left with 10 frames", "Shift left with a number bond", "Shift within 50", "Shift 10 pro" | `transcripts/PD_K-2_Intervention_and_Enrichment_AM_transcript.md` (the grade 1 "add to 20" lesson); `Downingtown_Parent_K-2_Workshop_transcript.md` (shift within 50) | His word for moving counters between two parts is "shift". Ours is "mover". Different words for the same kind of action. "Make 10" is the ordinary name of the strategy; he uses it as everyone does. | clear (the closeness is in the action, not the name) |
| Snake, and every worksheet title | PDF covers and headings | No title contains "make", "ten" or "mover". | clear |
| Minus Mania, Numskill, Breakapart, Funny Numbers and his other online games | not in the material | Not mentioned in any file, so not checked. | cannot tell from this material (would be settled by seeing the list of his games and their names) |

## Mechanic

| His item | Where | What his does | What ours does | Verdict |
| --- | --- | --- | --- | --- |
| Shift left with 10 frames (grade 1, add to 20) | `PD_K-2_..._AM_transcript.md` (near "Shift left with 10 frames"; "teach C"); `Parent_Workshop_K-1_Bethlehem_transcript.md` (the click-through "how many more makes 10" demo) | Two ten frames. A prompt asks how many to add to make 10; the counters that will move are highlighted; a click fills them in; then the child says how many more are left to add and gives "10 and n". A later lesson does the same with a number bond, then equations. The size of the sequence is his. | We ask how many fill the ten, then the group moves as one, then we ask for the total ("10 and 4 make how many?"). Stages go counters, blank, numerals, missing. | **close: owner should look** |
| The make-10 strategy | all of: `Downingtown`, `Bethlehem`, `K-1_Essentials_PM`, `PD_K-2_..._AM` | His central grade 1 strategy; he teaches moving from the second number, and also five and five. | The same strategy, second number first; "split either number" is a later stage and is not built. | generic overlap only (make-10 is named in ADR 0005 as allowed) |
| Shift within 50 | `Downingtown_Parent_K-2_Workshop_transcript.md` | A regrouping lesson: 30 and 1 becomes 20 and 11. | Different skill: how many more to the next ten, and adding across it. | clear |
| Next ten and across it (37 + 8, 97 + 7, 56 + 6) | `Bethlehem` (the "37 plus" and "97 plus seven" stretch) | He teaches making the next ten when adding to a two-digit number. | The same skill, `g1-next-ten` and `g1-add-across-next-ten`. | generic overlap only (a grade 1 standard, 1.NBT) |
| Subtracting across 10: take to ten, take from ten, think of the missing part | `Downingtown` (12 minus 5: take 2 then 3; take the top row; part and whole); `Bethlehem` (15 minus 6: take 5 then 1; or take six as two groups of three); `PD_K-2_..._AM` (17 minus 9, including compensation) | Several ways, shown on ten frames. | Three ways: take to ten, take from ten, missing part. No compensation, no groups of three. | generic overlap only (all three are in CCSS 1.OA.6) |
| Snake (K and grade 1) | `kindergarten-worksheets/02tt10.pdf` p3; `grade-1-worksheets/02tt11.pdf` p3 | A winding chain of boxes joined by plus and minus steps; each empty box combines the two before it; the last box checks the answer. | One fact at a time. | clear |
| Maze (grade 1) | `grade-1-worksheets/02tt21.pdf` p3 | A grid of sums and differences; circle those whose answer is 4. | No grid. | clear |
| Fill in the Blank, Riddle Puzzles (grade 1) | `02ww11.pdf` p2 and p4; `01ww11.pdf` p2 and p4 | Add-to and take-from word problems; the answer's letters spell a riddle. | No story. | clear |
| Tang-A-Row, Equato (grade 1) | `02tt31.pdf` p2; `02tt11.pdf` p6 | Make equations true from a bank of digits used once. | The missing stage is one equation, `8 + ☐ = 14`. | generic overlap only |
| Mystery Numbers (grade 1) | `02tt31.pdf` p6 | Two-digit numbers made from three digits to fit clues such as "3 more tens than ones". | Different: place value as a clue puzzle. | clear |
| Kakooma (grade 1), Word Search, Digit Detective, Number Buddies, Square, Gridlock, Shape Up, Pictarithms, Who Am I?, Split Decision, More or Less | `02tt11.pdf`, `02tt21.pdf`, `02tt31.pdf`, `02ww11.pdf`, `01ww11.pdf` | Clue, search and sum puzzles. | None moves counters to make a ten. | clear |

## Layout

| His item | Where | What his looks like | What ours looks like | Verdict |
| --- | --- | --- | --- | --- |
| Two ten frames | `02tt11.pdf` p4 (NumTanga cards) | Small frames stacked vertically in a card. | Side by side, the first filling first; the move goes between a frame and a dashed place. | generic overlap only |
| Tens and ones, within 100 | `02tt11.pdf` p4 (NumTanga, base-ten pictures); transcripts (`K-1_Essentials_PM`: base-ten blocks, discs; `PD_K-2_..._AM`: tens and ones in one colour each) | On paper, tens drawn as stacked ten frames; in the transcripts, base-ten blocks and discs, with one colour for tens and one for ones. | Small filled ten frames in a row with a gap after five, and one ten frame for the ones; tens colour purple, ones teal. | generic overlap only. The colour rule is his teaching advice, credited in design.md, not a worksheet layout. His place value tool's screen is not in the material. |
| A two-digit answer | `02tt31.pdf` p6 | An answer box split into two cells, tens and ones, written by hand. | A tap pad with a tens row (10 to 90) and a ones row (0 to 9) and a readout ("90 and 4"). | clear |
| Subtracting picture | no counterpart | Sheets are static; transcripts describe crossing off counters. | Two ten frames, a dashed place for the taken counters, covers. | clear |
| Equation with a box | `02tt31.pdf` p2; `02tt11.pdf` p6 | Blank lines or cells in a bank puzzle. | `8 + ☐ = 14` in a strip. | generic overlap only |
| Celebration strip, character, scene, pads | not in the material | no counterpart | ours only | clear |
| The Shift tools' screens | not seen | Described only: ten frames, highlighted counters, "click next", then a number bond, then equations (`PD_K-2_..._AM`). | as above | cannot tell from this material (would be settled by seeing the Shift lessons' screens) |

## For the owner

The one pair to look at: **our adding-across-10 counters stage against his "Shift left" lessons**, as described in `transcripts/PD_K-2_Intervention_and_Enrichment_AM_transcript.md` and in the click-through demo in `Parent_Workshop_K-1_Bethlehem_transcript.md`.

- What matches: two ten frames; the second number's counters move into the first frame to make a ten; the child says how many to make ten before the move; then "10 and n".
- Why it is probably fine: that is the make-10 strategy, which ADR 0005 allows by name, and the order (how many to ten, then the total) follows from the strategy itself. It is not one of his named puzzles and it has no worksheet layout. The name, the lifting group, the pads, the celebration and the scene are ours. The wording of his lessons is not used.
- Why it is flagged anyway: his lessons put the same steps in the same order, and we never see their screens, so layout cannot be compared.
- No change is suggested. If the owner looks at his Shift lessons and finds the frames, highlighting or wording close, the places to vary are the counters stage's look and wording.

## What this page could not check

His online games (Minus Mania, Numskill, Breakapart, Funny Numbers and any others) are not in the material and were not checked. The Shift lessons and his place value tools are described aloud only. Subtraction methods are compared with what he demonstrates in the transcripts, not with a worksheet, because no worksheet in the material subtracts across ten.
