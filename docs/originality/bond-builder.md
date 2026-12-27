# Originality check: Bond builder

Game: two parts and their total, as a number bond. First the join: two parts are given and the child says the total ("One part is 2. The other part is 3. What's the total?", skills `k-join-to-5`, `k-join-to-10`). Then the split: a total is split into two parts and the child says the missing part ("The total is 5. One part is 2. What's the other part?"). Stages: counters (for a split, tap to split, the rest is covered), blank, numerals (a number bond picture), missing (`2 + ☐ = 5`, or `2 + 3 = ☐` for a join), fast (splits only). How it teaches: [../teaching/bond-builder.md](../teaching/bond-builder.md). Checked 2026-11-11 against `reference/greg-tang/` (file list and limits in [README.md](README.md)), the rows on the bond and the join rewritten after fidelity round 1 changed both, and the whole page rewritten the same day for the amended [ADR 0005](../adr/0005-original-games-no-greg-tang-recreation.md) ("How close a game may be"). Paths below are inside that folder.

The page records two things. **(a) What ours follows of his, and how closely**, in what it teaches and how it plays. Following him is a good thing. **(b) That four things are not reproduced**: his names and titles, his artwork and characters, his written text and worksheet pages copied as they are, and the look of his screens. Each is checked against the page or screenshot named.

What ours shows: at the counters stage a five or ten frame of teal counters; for a split, on a tap one group leaves as a unit to its own dashed place beside the frame (above it on a phone held upright, [Interpretation 62](../app/62-wide-pictures-stacked-on-a-phone-held-upright.md); the place and the move are ours either way), and the rest stays under a plain grey cover; for a join, both parts are in view at once, one in the frame and one in its place. With them, one number bond: the total in a circle on top, the two parts in smaller circles below, each part joined to the total by a line, labelled "total" and "part" in small type, the unknown a question mark (for a join, the empty total: `?` over 2 and 3). At the numerals stage that bond alone; at the missing stage a single equation with an empty box, its numbers labelled. The celebration restates the maths ("2 and 3 make 5"; for equal parts, "3 and 3 make 6. Two groups of 3 is 6."). Code: `src/pictures/split.ts`, `src/pictures/bond.ts`, `src/games/bond-builder/view.ts`, `src/app/styles.css` (`.bond-numerals`).

## (a) What ours follows

Verdict words: **follows closely** (same teaching and same play, as far as the material shows); **follows** (the same method or skill, played our way); **same task** (the same question asked); **different skill** (nothing of his to follow); **not seen** (known only from what he says aloud).

| His item | Where | What his does | What ours does, and how close | Verdict |
| --- | --- | --- | --- | --- |
| Mystery Numbers (grade K) | `kindergarten-worksheets/02tt30.pdf` p6 (page viewed 2026-11-11) | Nine small bonds on one page in a dashed grid; in each, the two parts are given (one as a numeral, one as a hand showing fingers) and the child counts on and writes the total in the empty top circle. | The join (`k-join-to-5`, `k-join-to-10`) is **the same task**: two parts joined to an empty total, "What's the total?". Under the amended rule, following his task is allowed. The owner chose to keep it on 2026-11-11, and two parts to the total before a missing part is how he orders bond work (rules R103 to R105, citing this page). The split is the other way round: the total and one part given, the other part asked. | **same task; kept (owner decision, 2026-11-11)** |
| The method: draw a bond, then equations | `K-1_Essentials_PM_transcript.md` (the cookies and snails problems); `PD_K-2_..._AM_transcript.md` ("the number bond is our P") | Concrete, then bond picture, then equation; "eight equations for one picture". | Stages run counters, blank, numerals (bond), missing (equation). The four equations of one bond are not built (teaching page, "Not built yet"). | **follows closely** |
| The bond, part, part, total | all five transcripts; `PD_K-2_..._AM_transcript.md` (the stretch on drawing part, part, total) | He draws the total larger than the parts, uses one bond symbol throughout the grades, labels it part, part, total, and says "What's the other part?". | The same words and the same shape: total on top, two smaller parts joined to it. | **follows closely** |
| Equal groups, said aloud | `Downingtown_Parent_K-2_Workshop_transcript.md` (two groups of four, four groups of two); `Parent_Workshop_K-1_Bethlehem_transcript.md` (three groups of five); `PD_K-2_..._AM_transcript.md` | A way of speaking about the same quantity, used throughout. | The celebration says "3 and 3 make 6. Two groups of 3 is 6." for equal parts. No multiplication sign; not tracked as a skill. | **follows** |
| Fill in the Blank (grade 1) | `grade-1-worksheets/02ww11.pdf` p4; `01ww11.pdf` p4 | An add-to story with a number bank; the child fills a box labelled start, more and total, then the blanks in the sentence. | No story, no bank. The question is the bond itself; the shared idea is two parts and a total. | **follows** (the idea of start, more and total as parts and a total) |
| Pictarithms | `02tt31.pdf` p5 (grade 1); the K sheet `02tt30.pdf` p5 is a shape-counting sheet with the same title | Grade 1: bonds stacked into a tree; the child finds the value of each shape and finishes an equation. The transcript (`K-1_Essentials_PM_transcript.md`, the "nest of number bonds" stretch) says the idea is a total that is also a part. | One bond per question; parts are never totals in a bigger bond. Not built. | **different skill** |
| Shape Up (grade 1) | `02tt31.pdf` p4 | Two numbers on the left and right of a diamond; the child writes their sum at the top and their difference at the bottom. | One total, two parts. | **different skill** |
| Kakooma | `02tt10.pdf` p5; `02tt11.pdf` p5 | In each small group of four, circle the number that is the sum of two others; copy the circled numbers into a final cross and add. | No search among numbers; no cross. | **different skill** |
| Square (grade 1) | `02tt21.pdf` p6 | Fill white squares so grey squares equal the sum of their row or column. | No grid. | **different skill** |
| Tang-A-Row, Equato (grade 1) | `02tt31.pdf` p2; `02tt11.pdf` p6 | Make each equation true using each digit of a bank once. | The missing stage is one equation, one box. | **follows** (the equation with a gap only) |
| Split Decision | `02ww10.pdf` p3; `02ww11.pdf` p3 | Compare two people's amounts; choose who has more or fewer. | Splitting one total into parts. | **different skill** |
| Number Buddies | `kindergarten-worksheets/02tt20.pdf` p5; `grade-1-worksheets/02tt21.pdf` p5 | A matching puzzle (draw lines from a clue to a number on each side). | Not the same activity. | **different skill** |
| Breakapart | `online-games/breakapart-*.png` | Breaks a number apart inside a written sum, picking from four tiles against a clock. See [make-ten-mover.md](make-ten-mover.md). | Shows a total and its parts as counters and as one joined bond, and asks for the total or a part on an open pad, untimed. | **follows** (splitting a number into two parts) |
| His online bond tools and other games | not in the material | not seen | not applicable | **not seen** |

## (b) Not reproduced

### Name

| His item | Where | Compare | Verdict |
| --- | --- | --- | --- |
| Number Buddies | `02tt20.pdf` p5; `02tt21.pdf` p5 | "Bond" and "Buddies" share only an initial letter. | not reproduced |
| Mystery Numbers, Split Decision, Fill in the Blank, and every other sheet title | PDF headings | None contains "bond" or "builder". "Split Decision" shares the idea of "split" with our internal skill names (`k-split-to-5`) and a button label ("Split the counters"), not with the game's name. | not reproduced |
| "Number bond", "part, part, total", "break apart" | all five transcripts | The ordinary names of the idea; he uses them as everyone does, and ours uses the same ones. They are teaching words, not titles. | not reproduced (generic words, allowed) |
| Breakapart, Math Limbo and his other online games | screenshots; not in the material | "Break apart" appears in the transcripts as an ordinary verb phrase and is never a title in ours. | not reproduced |

### Artwork and characters

| His item | Where | Compare | Verdict |
| --- | --- | --- | --- |
| Mystery Numbers | `02tt30.pdf` p6 | Hand pictures showing fingers, nine to a page, a title in his style. Ours is numerals and counters in our own scene with our own characters; no hands. | not reproduced |
| Other worksheets | the PDFs | Emoji fruit, shapes, hands. None used. | not reproduced |
| Breakapart | screenshots | His three-dot bond logo, purple menu button and yellow hint button. None used. | not reproduced |
| His online bond tools | not in the material | not seen | cannot tell from this material |

### Written text

| His item | Where | Compare | Verdict |
| --- | --- | --- | --- |
| Mystery Numbers' instruction to count on, and the line pointing to his site | `02tt30.pdf` p6 | Not used. | not reproduced |
| Fill in the Blank's story and its boxes' labels ("Start", "More", "Total") | `02ww11.pdf` p4; `01ww11.pdf` p4 | Not used. Ours labels the bond "total" and "part", his teaching words (rule book R55). | not reproduced |
| Breakapart's instructions and box labels ("Double", "The rest") | screenshots | Not used. | not reproduced |
| The words said to the child | transcripts | "The total is 5. One part is 2. What's the other part?" is his phrasing (rules R6 to R8), and ADR 0005 allows following the words said to the child. They are not copied worksheet text. | follows (allowed) |

### The look of the screen

| His item | Where | What his looks like | What ours looks like | Verdict |
| --- | --- | --- | --- | --- |
| Number bond on a worksheet | `02tt30.pdf` p6 (page viewed 2026-11-11) | Three circles: one on top, two below, joined to the top by two short lines that meet under it. Top blank; the bottom-left circle holds a numeral, the bottom-right a hand picture. Nine to a page in a dashed grid, under a title and an instruction to count on. | Three circles: total on top, two smaller parts below, each joined to the top circle by its own line from edge to edge, labelled "total" and "part"; numerals only, a question mark for the unknown. One on the screen at a time, beside or above the counters. For a join the top circle is the unknown. | not reproduced. The joined bond with the total on top is standard notation he uses (rule book R52 and R53; R54, one shape for all ages, is a deliberate difference from him; ADR 0010 says to use it as he does). The page's own layout (grid, hands, title) is not taken. |
| Total over start and more | `02ww11.pdf` p4; `01ww11.pdf` p4 | A tall box labelled "Total" over two smaller boxes labelled "Start" and "More". | No boxes, no labels. | not reproduced |
| Nested bond tree | `02tt31.pdf` p5 | Shapes and circles in a branching tree. | None. | not reproduced |
| Diamond of four circles | `02tt30.pdf` p4; `02tt31.pdf` p4 | A diamond with a circle at each corner. | None. | not reproduced |
| Counters stage: group leaves, the rest covered | not in the material | The sheets are static; the transcripts describe taking groups away from a ten frame (`Parent_Workshop_K-1_Bethlehem`, `Downingtown`), with no cover. | A group moves to a dashed place; a plain grey cover hides the rest. | not reproduced |
| Five frame or ten frame under the counters | `02ww10.pdf` p4; `02tt10.pdf` p6 | Ten frame with fruit on the top row; a row of five boxes for drawing. | The standard frames in a dark-rimmed board. | not reproduced (the standard tool) |
| Equation with a box | `02tt30.pdf` p2 | Blank lines in a digit-bank puzzle. | `2 + ☐ = 5`. | not reproduced (a standard equation) |
| Breakapart's bond | screenshots | A bond of two square boxes under a written sum, joined by a caret, with word labels, and four teal tiles below. | A round bond on its own, with the total on top. | not reproduced |
| His online bond tools' screens | not in the material | not seen | | cannot tell from this material |

## Breakapart (checked 2026-11-11 from four screenshots)

See [make-ten-mover.md](make-ten-mover.md) for what the screenshots show and the four-item check. Against Bond builder: his game breaks a number apart inside a written sum, to use a strategy, by picking from four tiles against a clock. Bond builder shows a total and its parts as counters and as one joined bond, and asks for the total or a part on an open pad, untimed. Follows: **the idea** of splitting a number into two parts. Name, artwork, text and look: not reproduced.

## What this page could not check

His online games (Breakapart, Math Limbo and any others) are known only from screenshots, or not at all. The material has no screen of any online bond tool of his.

## Tens as units, checked 2026-12-27 (issue #156)

"3 tens and 4 tens make 7 tens" follows his way of counting tens as units; "10 tens make 100" is in two of his texts, and our sentences are not. A disc marked 10 in a ten frame is the app's own drawing of a standard place-value disc; his grade 2 pictures use such discs too, drawn differently. Name, artwork, text and look: **not reproduced**. His worksheet PDFs were not checked.
