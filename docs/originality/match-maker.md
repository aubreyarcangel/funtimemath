# Originality check: Match maker

Game: two numbers, each a strip of boxes, one strip over the other, box over box; the child taps the same key (=) or the row with more (or fewer), then says how many more (or fewer). Three counters-only skills: within 5 and within 10 (kindergarten), within 20 (grade 1). How it teaches: [../teaching/match-maker.md](../teaching/match-maker.md). Checked 2026-11-11 against `reference/greg-tang/` (file list and limits in [README.md](README.md)), under [ADR 0005](../adr/0005-original-games-no-greg-tang-recreation.md), for the first build (two frames box over box, "which has more" only). Re-checked 2026-11-12 for what changed that day (the strip picture, the "fewer" questions and the new spoken lines): the grade 1 sheet `grade-1-worksheets/02ww11.pdf` p.5 and two online-game screenshots, `online-games/math-limbo-2-nine.png` and `online-games/numskill-2-three-sets.png`, were opened again and compared with the strip; the kindergarten sheet and the other screenshots were compared from the 2026-11-11 viewing and their descriptions in the rules (section 9), not reopened. Paths below are inside that folder. The name "Match maker" was accepted by the owner on 2026-11-12.

What ours shows: two strips of boxes in our board-and-wells style in a white panel (the tap target) on the child's softened world ([app.md](../app.md) Interpretations 53 and 54; until issue #37 the panel was drawn as nothing on the flat question colour, Interpretation 51), one strip per number (5, 10 or 20 boxes, a gap after every five, a wider one after ten), one over the other, solid round counters in the shared ones and tens colours, and a large "=" key beside them. After a wrong first try, slate lines join the counters one to one and dark rings go round the extras. A celebration card shows the two numbers, top over bottom, and the extras' count in a ring, with the theme's character. Code: `src/pictures/compare.ts`, `src/games/match-maker/`.

## (a) What ours follows

| His item | Where | What his does | What ours does, and how close | Verdict |
| --- | --- | --- | --- | --- |
| Comparing questions in his worksheet tool | `transcripts/K-1_Essentials_PM_transcript.md` (near "Quantify the difference") | Asks, of a picture graph: are they the same; how are they different, more or fewer; how many more | The same order: "Are they the same? Or does one have more?" (or fewer), then how many | **follows closely** (the order of questions) |
| Two ten frames compared | `transcripts/Parent_Workshop_K-1_Bethlehem_transcript.md` ("put another 10 frame out", "do they both have a five", "one extra"); KE ("the eight and the nine up there at the same time") | Two quantities on ten frames, kept in view, compared by their fives and the extra | Two numbers on frames, kept in view; the extras ringed | **follows closely** |
| More or Less (kindergarten) | `kindergarten-worksheets/02ww10.pdf` p.5 | Two labelled rows of pictures (3 and 5); count each; the child draws a line from each to one below, circles the extras, says how many extra | The game draws the same lines and circles as help; we do not ask each count | **follows** (the matching is drawn for the child, not by the child) |
| More or Less (grade 1) | `grade-1-worksheets/02ww11.pdf` p.5 | A three-row picture graph; which has more, how many more; which has fewer, how many fewer; how many in all | Which has more and how many more, or which has fewer and how many fewer (about half each) | **follows** (four of its five questions) |
| His online games | `online-games/` | None compares two quantities | | **different skill** |

## (b) Not reproduced

| Kind | His item | Where | Compare | Verdict |
| --- | --- | --- | --- | --- |
| Name | "More or Less" (both worksheets), "Wordy Wednesday" | the two PDFs' headings | Ours is "Match maker". No word of his titles. His title says "less"; ours never does (R15) | not reproduced |
| Name | Breakapart, Math Limbo, Numskill, Ten Frame Mania | screenshots | No word in common | not reproduced |
| Artwork | Line-drawn apples, oranges and pears in labelled rows, a dashed mark after five, a name box and pack table | the two PDFs | Plain coloured counters in our frames, our world and characters; no fruit, no labels, no table | not reproduced |
| Written text | "Draw a line from each apple to an orange.", "Circle the extra oranges.", "How many extra oranges?", "Are there more apples or more oranges?", "Use the chart to answer the questions." | the two PDFs | No sentence of either sheet is used. Our lines are new: "Are they the same? Or does one have more?", "How many fewer on the top?", "Match them up.", "7 is 3 more than 4. 4 is 3 fewer than 7." | not reproduced |
| Look of the screen | A black-and-white page: label column, rows of pictures, a vertical rule, numbered questions with answer lines | the two PDFs | Our app screen: two strips of the app's own boxes in a white panel on the child's own sticker world, softened (issue #37; before it, the flat question colour), a big key, the shared number pad. The aligned rows are his teaching (allowed); his labels, pictures, rule and answer lines are not here | not reproduced |
| Look | His comparing tool's screen | not seen (described aloud in KE only) | | cannot tell from this material |
| Look | The grade 1 sheet's chart: a label column, rows of line-drawn fruit, a dashed line after five and another after ten | `grade-1-worksheets/02ww11.pdf` p.5 | Our strips place counters in boxes in the same aligned rows with a gap after five and a wider one after ten, which is his teaching (aligned rows, marked fives; allowed). No labels, no fruit, no dashed rules, no vertical axis, no question list | not reproduced |
| Look | Numskill's sets: rows of three empty grey boxes, labelled "SET 1" to "SET 3"; Math Limbo's ten frame of pictures on a blue half | `online-games/numskill-2-three-sets.png`, `online-games/math-limbo-2-nine.png` | Boards of five rounded wells with an ink rim, coloured counters, no labels, no split screen | not reproduced |

Shared, and standard: ten frames, five frames, rows matched one to one, circling extras, "=" for "the same". These are ordinary teaching tools.

## What this page could not check

His worksheet tool and any comparing game of his are described aloud only. One week of each puzzle pack was seen.
