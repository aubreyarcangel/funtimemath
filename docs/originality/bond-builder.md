# Originality check: Bond builder

Game: two parts and their total, as a number bond. First the join: two parts are given and the child says the total ("One part is 2. The other part is 3. What's the total?", skills `k-join-to-5`, `k-join-to-10`). Then the split: a total is split into two parts and the child says the missing part ("The total is 5. One part is 2. What's the other part?"). Stages: counters (for a split, tap to split, the rest is covered), blank, numerals (a number bond picture), missing (`2 + ☐ = 5`, or `2 + 3 = ☐` for a join), fast (splits only). How it teaches: [../teaching/bond-builder.md](../teaching/bond-builder.md). Checked 2026-11-11 against `reference/greg-tang/` (file list and limits in [README.md](README.md)), and the rows on the bond and the join rewritten the same day after fidelity round 1 changed both. Paths below are inside that folder.

What ours shows: at the counters stage a five or ten frame of teal counters; for a split, on a tap one group leaves as a unit to its own dashed place beside the frame, and the rest stays under a plain grey cover; for a join, both parts are in view at once, one in the frame and one in its place. With them, one number bond: the total in a circle on top, the two parts in smaller circles below, each part joined to the total by a line, labelled "total" and "part" in small type, the unknown a question mark (for a join, the empty total: `?` over 2 and 3). At the numerals stage that bond alone; at the missing stage a single equation with an empty box, its numbers labelled. The celebration restates the maths ("2 and 3 make 5"; for equal parts, "3 and 3 make 6. Two groups of 3 is 6."). Code: `src/pictures/split.ts`, `src/pictures/bond.ts`, `src/games/bond-builder/view.ts`, `src/app/styles.css` (`.bond-numerals`).

## Name

| His item | Where | Compare | Verdict |
| --- | --- | --- | --- |
| Number Buddies | `kindergarten-worksheets/02tt20.pdf` p5; `grade-1-worksheets/02tt21.pdf` p5 | A matching puzzle (draw lines from a clue to a number on each side). "Bond" and "Buddies" share only an initial letter. | clear |
| Mystery Numbers, Split Decision, Fill in the Blank, and every other sheet title | PDF headings | None contains "bond" or "builder". "Split Decision" shares the idea of "split" with our internal skill names (`k-split-to-5`) and a button label ("Split the counters"), not with the game's name. | clear |
| "Number bond", "part, part, total", "break apart" | all five transcripts | The ordinary names of the idea; he uses them as everyone does. | clear (generic) |
| Breakapart, Math Limbo and his other online games | not in the material | Not mentioned in any file, so not checked. "Break apart" appears in the transcripts only as an ordinary verb phrase. | cannot tell from this material (would be settled by seeing the list of his games and their names) |

## Mechanic

| His item | Where | What his does | What ours does | Verdict |
| --- | --- | --- | --- | --- |
| Mystery Numbers (grade K) | `kindergarten-worksheets/02tt30.pdf` p6 (page viewed 2026-11-11) | Nine small bonds on one page in a dashed grid; in each, the two parts are given (one as a numeral, one as a hand showing fingers) and the child counts on and writes the total in the empty top circle. | The join (`k-join-to-5`, `k-join-to-10`) is **the same task**: two parts joined to an empty total, "What's the total?". Ours is one plain joined bond at a time on a screen, in standard notation (numerals in circles, the total on top), with the counters beside it and an open number pad; none of that page's layout: no grid of nine, no hands, no title, no writing in the circle. The split is the other way round: the total and one part given, the other part asked. | **same task; kept (owner decision, 2026-11-11)**. The join's task is his puzzle's task, and it is kept under ADR 0010's rule that standard notation he uses (the number bond with its total and parts joined) is used the way he uses it: two parts to the total is how he orders bond work (rules R103 to R105, citing this page). What is not taken is the page: its grid, hands, title and layout. |
| Fill in the Blank (grade 1) | `grade-1-worksheets/02ww11.pdf` p4; `01ww11.pdf` p4 | An add-to story with a number bank; the child fills a box labelled start, more and total, then the blanks in the sentence. | No story, no bank. The question is the bond itself. | generic overlap only |
| Pictarithms | `02tt31.pdf` p5 (grade 1); the K sheet `02tt30.pdf` p5 is a shape-counting sheet with the same title | Grade 1: bonds stacked into a tree; the child finds the value of each shape and finishes an equation. The transcript (`K-1_Essentials_PM_transcript.md`, the "nest of number bonds" stretch) says the idea is a total that is also a part. | One bond per question; parts are never totals in a bigger bond. | clear |
| Shape Up (grade 1) | `02tt31.pdf` p4 | Two numbers on the left and right of a diamond; the child writes their sum at the top and their difference at the bottom. | One total, two parts. | clear |
| Kakooma | `02tt10.pdf` p5; `02tt11.pdf` p5 | In each small group of four, circle the number that is the sum of two others; copy the circled numbers into a final cross and add. | No search among numbers; no cross. | clear |
| Square (grade 1) | `02tt21.pdf` p6 | Fill white squares so grey squares equal the sum of their row or column. | No grid. | clear |
| Tang-A-Row, Equato (grade 1) | `02tt31.pdf` p2; `02tt11.pdf` p6 | Make each equation true using each digit of a bank once. | The missing stage is one equation, one box. | generic overlap only |
| Split Decision | `02ww10.pdf` p3; `02ww11.pdf` p3 | Compare two people's amounts; choose who has more or fewer. | Splitting one total into parts. | clear |
| Equal groups, said aloud | `Downingtown_Parent_K-2_Workshop_transcript.md` (two groups of four, four groups of two); `Parent_Workshop_K-1_Bethlehem_transcript.md` (three groups of five); `PD_K-2_..._AM_transcript.md` | A way of speaking about the same quantity he uses throughout. | Our celebration says "3 and 3 make 6. Two groups of 3 is 6." for equal parts. No multiplication sign; not tracked as a skill. | generic overlap only (a phrase; design.md section 2 already credits it) |
| The method: draw a bond, then equations | `K-1_Essentials_PM_transcript.md` (the cookies and snails problems); `PD_K-2_..._AM_transcript.md` ("the number bond is our P") | Concrete, then bond picture, then equation; "eight equations for one picture". | Our stages run counters, blank, numerals (bond), missing (equation). | generic overlap only (concrete, pictorial, abstract) |
| His online bond tools (Breakapart and others) | not in the material | not seen | not applicable | cannot tell from this material |

## Layout

| His item | Where | What his looks like | What ours looks like | Verdict |
| --- | --- | --- | --- | --- |
| Number bond on a worksheet | `02tt30.pdf` p6 (page viewed 2026-11-11) | Three circles: one on top, two below, joined to the top by two short lines that meet under it. Top blank; the bottom-left circle holds a numeral, the bottom-right a hand picture. Nine to a page in a dashed grid, under a title and an instruction to count on. | Three circles: total on top, two smaller parts below, each joined to the top circle by its own line from edge to edge, labelled "total" and "part"; numerals only, a question mark for the unknown. One on the screen at a time, beside or above the counters. For a join the top circle is the unknown, as on his page. | **standard notation, used as he uses it (ADR 0010)**. A joined bond with the total on top is the standard number bond he says he uses everywhere (R52 to R54); ours is joined like his, and asks for the total in the joins, as his page does. It takes none of the page's layout: no grid, no hands, no title. |
| Total over start and more | `02ww11.pdf` p4; `01ww11.pdf` p4 | A tall box labelled "Total" over two smaller boxes labelled "Start" and "More". | No boxes, no labels. | clear |
| Nested bond tree | `02tt31.pdf` p5 | Shapes and circles in a branching tree. | None. | clear |
| Diamond of four circles | `02tt30.pdf` p4; `02tt31.pdf` p4 | A diamond with a circle at each corner. | None. | clear |
| Counters stage: group leaves, the rest covered | not in the material | The sheets are static; the transcripts describe taking groups away from a ten frame (`Parent_Workshop_K-1_Bethlehem`, `Downingtown`), with no cover. | A group moves to a dashed place; a plain grey cover hides the rest. | clear |
| Five frame or ten frame under the counters | `02ww10.pdf` p4; `02tt10.pdf` p6 | Ten frame with fruit on the top row; a row of five boxes for drawing. | The standard frames in a dark-rimmed board. | generic overlap only |
| Equation with a box | `02tt30.pdf` p2 | Blank lines in a digit-bank puzzle. | `2 + ☐ = 5`. | generic overlap only |
| His bond picture in the transcripts | `PD_K-2_..._AM_transcript.md` (the stretch on drawing part, part, total) | He describes drawing the total larger than the parts, and says he keeps one bond symbol throughout grades. | Our total circle is at least as large as the parts. | generic overlap only |

## For the owner

**Owner decision, 2026-11-11: keep it.** The join (two parts joined to an empty total, "What's the total?") is the same task as his kindergarten Mystery Numbers puzzle (`kindergarten-worksheets/02tt30.pdf` p6), and our bond is now drawn joined, as his is. It is kept because ADR 0010 says standard notation he uses (the number bond with its total and parts joined) is used the way he uses it, and because two parts to the total before a missing part is his order for bond work (R103 to R105). What stays ours and different from that page: one plain bond at a time on a screen, numerals only (no hands), labelled, beside the counters, answered on an open number pad; no grid of nine, no title, no written answer in the circle.

## Breakapart (checked 2026-11-11 from four screenshots)

See [make-ten-mover.md](make-ten-mover.md) for what the screenshots show. Against Bond builder: his game breaks a number apart inside a written sum, to use a strategy, by picking from four tiles against a clock. Bond builder shows a total and its parts as counters and as one joined bond, and asks for the total or a part on an open pad, untimed. Name: clear. Mechanic: **generic overlap only** (splitting a number into two parts). Layout: clear (his bond is two square boxes under a number in an equation; ours is a round bond on its own, with the total on top).

## What this page could not check

His online games (Breakapart, Math Limbo and any others) are not in the material and were not checked. The material has no screen of any online bond tool of his.
