# Originality check: Bond builder

Game: a total is split into two parts; the child says the missing part ("5 is 2 and how many?"). Stages: counters (tap to split, the rest is covered), blank, numerals (a number bond picture), missing (`2 + ☐ = 5`), fast. How it teaches: [../teaching/bond-builder.md](../teaching/bond-builder.md). Checked 2026-11-11 against `reference/greg-tang/` (file list and limits in [README.md](README.md)). Paths below are inside that folder.

What ours shows: at the counters stage a five or ten frame full of teal counters; on a tap one group leaves as a unit to its own dashed place beside the frame, and the rest stays under a plain grey cover. At the numerals stage a number bond picture: the total in a circle on top, and below it the given part in a circle and an empty circle for the answer, with no lines between them. At the missing stage a single equation with an empty box. The celebration restates the maths ("2 and 3 make 5"; for equal parts, "Two groups of 3 make 6"). Code: `src/pictures/split.ts`, `src/games/bond-builder/view.ts`, `src/app/styles.css` (`.bond-numerals`).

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
| Mystery Numbers (grade K) | `kindergarten-worksheets/02tt30.pdf` p6 | Nine small bonds on one page; the part numbers are given (one as a numeral, one as fingers) and the child writes the total by counting on. | One bond at a time; the total and one part are given and the child says the other part. | generic overlap only (a bond with something unknown) |
| Fill in the Blank (grade 1) | `grade-1-worksheets/02ww11.pdf` p4; `01ww11.pdf` p4 | An add-to story with a number bank; the child fills a box labelled start, more and total, then the blanks in the sentence. | No story, no bank. The question is the bond itself. | generic overlap only |
| Pictarithms | `02tt31.pdf` p5 (grade 1); the K sheet `02tt30.pdf` p5 is a shape-counting sheet with the same title | Grade 1: bonds stacked into a tree; the child finds the value of each shape and finishes an equation. The transcript (`K-1_Essentials_PM_transcript.md`, the "nest of number bonds" stretch) says the idea is a total that is also a part. | One bond per question; parts are never totals in a bigger bond. | clear |
| Shape Up (grade 1) | `02tt31.pdf` p4 | Two numbers on the left and right of a diamond; the child writes their sum at the top and their difference at the bottom. | One total, two parts. | clear |
| Kakooma | `02tt10.pdf` p5; `02tt11.pdf` p5 | In each small group of four, circle the number that is the sum of two others; copy the circled numbers into a final cross and add. | No search among numbers; no cross. | clear |
| Square (grade 1) | `02tt21.pdf` p6 | Fill white squares so grey squares equal the sum of their row or column. | No grid. | clear |
| Tang-A-Row, Equato (grade 1) | `02tt31.pdf` p2; `02tt11.pdf` p6 | Make each equation true using each digit of a bank once. | The missing stage is one equation, one box. | generic overlap only |
| Split Decision | `02ww10.pdf` p3; `02ww11.pdf` p3 | Compare two people's amounts; choose who has more or fewer. | Splitting one total into parts. | clear |
| Equal groups, said aloud | `Downingtown_Parent_K-2_Workshop_transcript.md` (two groups of four, four groups of two); `Parent_Workshop_K-1_Bethlehem_transcript.md` (three groups of five); `PD_K-2_..._AM_transcript.md` | A way of speaking about the same quantity he uses throughout. | Our celebration says "Two groups of 3 make 6" for equal parts. No multiplication sign; not tracked as a skill. | generic overlap only (a phrase; design.md section 2 already credits it) |
| The method: draw a bond, then equations | `K-1_Essentials_PM_transcript.md` (the cookies and snails problems); `PD_K-2_..._AM_transcript.md` ("the number bond is our P") | Concrete, then bond picture, then equation; "eight equations for one picture". | Our stages run counters, blank, numerals (bond), missing (equation). | generic overlap only (concrete, pictorial, abstract) |
| His online bond tools (Breakapart and others) | not in the material | not seen | not applicable | cannot tell from this material |

## Layout

| His item | Where | What his looks like | What ours looks like | Verdict |
| --- | --- | --- | --- | --- |
| Number bond on a worksheet | `02tt30.pdf` p6 | Three circles: one on top, two below, joined to the top by two short lines. Top blank; the bottom-left circle holds a numeral, the bottom-right a hand picture. Nine to a page in a dashed grid. | Three circles: total on top, given part and empty circle below, no lines, laid out by a grid. One on the screen at a time, large. | generic overlap only. Circle over two circles is the standard shape of a number bond; ours leaves out the lines and the hands, and asks for a part, not the total. |
| Total over start and more | `02ww11.pdf` p4; `01ww11.pdf` p4 | A tall box labelled "Total" over two smaller boxes labelled "Start" and "More". | No boxes, no labels. | clear |
| Nested bond tree | `02tt31.pdf` p5 | Shapes and circles in a branching tree. | None. | clear |
| Diamond of four circles | `02tt30.pdf` p4; `02tt31.pdf` p4 | A diamond with a circle at each corner. | None. | clear |
| Counters stage: group leaves, the rest covered | not in the material | The sheets are static; the transcripts describe taking groups away from a ten frame (`Parent_Workshop_K-1_Bethlehem`, `Downingtown`), with no cover. | A group moves to a dashed place; a plain grey cover hides the rest. | clear |
| Five frame or ten frame under the counters | `02ww10.pdf` p4; `02tt10.pdf` p6 | Ten frame with fruit on the top row; a row of five boxes for drawing. | The standard frames in a dark-rimmed board. | generic overlap only |
| Equation with a box | `02tt30.pdf` p2 | Blank lines in a digit-bank puzzle. | `2 + ☐ = 5`. | generic overlap only |
| His bond picture in the transcripts | `PD_K-2_..._AM_transcript.md` (the stretch on drawing part, part, total) | He describes drawing the total larger than the parts, and says he keeps one bond symbol throughout grades. | Our total circle is at least as large as the parts. | generic overlap only |

## For the owner

Nothing here needs a decision. If the owner wants more distance from the one shared picture, it is the numerals-stage bond (circle over two circles) against Mystery Numbers (`kindergarten-worksheets/02tt30.pdf` p6). That shape is the standard number bond and the ADR allows it. What ours already does differently: no joining lines, no finger pictures, total given and a part missing, one at a time.

## Breakapart (checked 2026-11-11 from four screenshots)

See [make-ten-mover.md](make-ten-mover.md) for what the screenshots show. Against Bond builder: his game breaks a number apart inside a written sum, to use a strategy, by picking from four tiles against a clock. Bond builder shows a total and its parts as counters and as one joined bond, and asks for the total or a part on an open pad, untimed. Name: clear. Mechanic: **generic overlap only** (splitting a number into two parts). Layout: clear (his bond is two square boxes under a number in an equation; ours is a round bond on its own, with the total on top).

## What this page could not check

His online games (Breakapart, Math Limbo and any others) are not in the material and were not checked. The material has no screen of any online bond tool of his.
