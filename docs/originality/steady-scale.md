# Originality check: Steady scale

Game: a written statement with a two-pan scale that stands for its equal sign, each side's counters on a pan; the child says what each side is worth, then whether the statement is true or false, and the scale is let go to check; at the last stage the child finds the missing number. Three counters-numerals-missing skills: within 5 and within 10 (kindergarten), within 20 (grade 1). How it teaches: [../teaching/steady-scale.md](../teaching/steady-scale.md). Checked 2026-11-20 against `reference/greg-tang/` (file list and limits in [README.md](README.md)), under [ADR 0005](../adr/0005-original-games-no-greg-tang-recreation.md), **against the design page only**. The game's screens do not exist yet, so every "look" row below compares his page with the design page's words and is marked "to confirm once the screen is built". Paths below are inside that folder. The name "Steady scale" is a placeholder from the prototype; the owner has not accepted it (open decision 1 on the design page).

**Opened for this check** (read in full unless marked): the unit notes of grade K units 3, 4, 7, 8 and 9 and the first part of grade 1 unit 4 (its lesson table, methods and first pictures); of grade 1 unit 2 and unit 5, only the lines about the scale, true or false, the equal sign, Teeter Tots and matching (by search, plus the lesson table of unit 2); `teacher-guide/puzzles.md`, its catalog table and the sections on joining forms (M3), balances (B1), comparison statements (B2) and false statements (F1), not the rest; `online-games/notes.md` sections 11 to 13 and the lines the searches found; `online-tools.md` and `site-map.md` by their headings and by search, and the digitools list in `site-map.md`. **Pictures opened:** `grade-k/unit-03/image11.png`, `grade-k/unit-04/image06.png`, `grade-k/unit-07/image16.png`, `grade-k/unit-07/image01.png`, `grade-k/unit-08/image05.png`, `grade-1/unit-02/image02.png`, `grade-1/unit-04/image06.png`, `grade-1/unit-04/image01.png`, `grade-1/unit-05/image14.png`, `grade-1/unit-05/image03.png`. **Not opened:** any `.mhtml` file; any `text.md` (the notes were read, not the text they summarise, so a claim here that rests on a notes file is a **secondary summary** of his text); the five transcripts (searched, not read, for this record); the worksheet PDFs (their text layer is garbled, a text search of them finds nothing, so they were not searched for the names and lines below; their puzzle names are those listed in [README.md](README.md)); the other pictures of the units; the unit PDF booklets and videos (not in the folder).

What ours shows, from the design page: the statement written along a beam, held balanced by two stands; each side's counters on its pan (a five frame within 5, a ten frame within 10, two ten frames within 20, the full one first), or at the numerals stage each pan under a plain cover; the side asked about highlighted; the number pad; after the answer a "True" key and a "False" key, each a word and a small picture of a scale; after the verdict the stands drop and the beam stays balanced or tips towards the side worth more. Code: `src/games/steady-scale/`, `src/pictures/balance.ts` (neither exists yet).

## (a) What ours follows

| His item | Where | What his does | What ours does, and how close | Verdict |
| --- | --- | --- | --- | --- |
| The equal sign as "is the same as" | K 3, K 4, K 7, K 8, G1 2, G1 4 notes; found also by search in the K-2 Intervention workshop transcript ("has the same value as") | "=" is read "is the same as" (or "has the same value as"), never "the answer is"; the child is asked what the sign means | Every line that reads a written statement aloud says "is the same as" (rules R20) | **follows closely** (the wording is his, as ADR 0005 allows for words said to the child) |
| A scale for a statement | K 3 image 11, K 4 image 06, K 7 image 16, K 8 image 05, G1 4 image 06 (opened); G1 2 image 02 (opened) | A written statement over a grey scale with a ten frame on each pan; a balanced beam is true, and the lower pan holds the greater value; the beam is drawn tilted in K 3, K 7 and G1 4, and balanced in G1 2's picture although its statement is false | The scale stands for "="; after the verdict the beam is balanced, or tips towards the side worth more; the stands hold it until then | **follows closely** (the teaching device); the stands are ours (see below) |
| True or false | the same pictures; K 3, K 4, K 7, K 8, G1 2, G1 4 notes | Two oval buttons, "True" and "False", over the statement | Two keys, "True" and "False", each with a small scale on it | **follows closely** (the question); the key faces differ (see (b)) |
| The sum of each side written first, then the judgement | K 3 image 11 (a 5 written under `3 + 2`, then "False" chosen); G1 2 notes | The child works out each side and writes it under it, then judges | Each side that adds is asked on the number pad, the total is written under it, then the verdict | **follows** (asked by a pad, not written by hand) |
| Statements with the total first, and with an operation on both sides | K 7 notes and image 16 (`2 + 3 = 2 + 1`); K 8 image 05 (`4 = 3 − 1`); G1 2 notes (`7 = 3 + 4`, "total on the left every few problems"); G1 4 image 06 (`7 + 6 = 5 + 6`) | He mixes in `5 = 4 + 1` forms and a sum on each side | Three forms: sum first, total first, both sides; both sides within 10 and within 20 | **follows closely** |
| A missing number found from the other side | G1 4 image 01 (`4 + ☐ = 11`, frames on both pans, "Fill in the missing number:"); G1 5 image 14 (`16 − 8 = ☐ − 9`); G1 4 notes ("What do you know about the other side?") | The known side's value is found first, then how many more the other side needs | The missing stage: what the whole side is worth first, then the missing number, then the check | **follows closely** |
| The known error of reading "=" as "the answer comes next" | K 3 notes (`3 + 2 = ▢ + 4`, a child writes 5) | He names the error and has children check each side | The trap: the number straight after "=" is the first side's total | **follows** (the statement shapes are ours) |
| Frames on the pans | K 3 image 11 and the others (ten frames even within 5, top row first); K 3 text calls them five frames | Ten frames on each pan, filled top row first, left to right; two stacked ten frames for 11 to 18 in G1 4 images 01 and 06 | A five frame within 5, a ten frame within 10, two ten frames, full first, within 20 | **follows** (rules R41, R92; the five frame within 5 is the rule book's reading of his text) |
| What's Wrong? | K 3, K 4, K 8 notes (K 3 image 05 by its notes only) | Two statements in a row; the child crosses out the one that is not true | One statement, true or false | **follows** (the same judgement, asked another way) |
| Teeter Tots | K 7 image 01, G1 5 image 03 (opened); K 3, K 4, K 8, G1 2, G1 4 notes | See-saws with shapes or stacked boxes and a bank of numbers; the child writes a hidden weight, the lower end is heavier | Not built (the design page lists it among its differences) | **different skill** |
| His online "Balanced Equations" tool | `site-map.md` section 6b, the digitools list (name only) | Named in the list of his tools, not opened | | **cannot tell from this material** (opening the tool would settle it) |

His scales that take away (K 4, K 8, G1 5) are not followed: ours only adds, because the app has no taking away within 10. That is a difference for the owner, recorded on the design page.

## (b) Not reproduced

| Kind | His item | Where | Compare | Verdict |
| --- | --- | --- | --- | --- |
| Name | "Teeter Tots" (sheets), "Teeter Tot" (K 4 text), "Balanced Equations" (his tools list, name only), "What's Wrong?", "More Or Less" | the sheets; `site-map.md` section 6b | Ours is "Steady scale". The search below found no hit for the two words together; "steady" appears alone only in ordinary prose (see below) | not reproduced |
| Artwork | A flat grey scale: two thin oval pans on posts, a round pivot on a triangle, a plain beam; ten frames of open circles and grey circles; values in orange; two oval buttons, one dashed and one thick | the opened pictures above | From the design page: a scale with two pans, a beam with a pointer in a notch, two stands that drop, plain covers, counters in the shared ones and tens colours. How it is drawn is not in the design page | to confirm once the screen is built |
| Written text | "Fill in the missing number:", "True or False", "Write the correct symbol:", "Fill each circle with a number from the bank to show how much it weighs.", "Draw an X over each number bond in each row that is NOT true!" | the opened pictures and notes | No sentence of his is used. Our lines are listed below, and each was searched | not reproduced (two plain words and one phrase of his teaching are shared; see below) |
| Look of the screen | A white page: the statement in large black type with a bracket and an orange value under each side, "True or False" ovals above it, a grey scale below with a frame on each pan | the opened pictures | From the design page: the statement along the beam, the two keys with a word and a small scale on each, a number pad, the child's softened world behind. Writing each side's total under it is his teaching and allowed; his bracket, his orange and his oval buttons are not to be drawn | to confirm once the screen is built |
| Look | The two buttons' faces: a plain word in an oval, the chosen one drawn thick | the opened pictures | Ours: a word and a small picture of a scale on each key | to confirm once the screen is built |

## Names and lines searched

Method: `grep -rIi` over `reference/greg-tang/`, excluding `.mhtml`, 2026-11-20. It covers the transcripts, the unit notes and texts, `puzzles.md`, `online-games/notes.md`, `online-tools.md`, `site-map.md` and the other notes. It does not cover the worksheet PDFs or the pictures (a text search of the PDFs finds nothing; their names are those in [README.md](README.md)). The transcripts are one long line per file, so a hit there is found in context by pattern.

| Searched | Result |
| --- | --- |
| "Steady scale" | No hit |
| "steady" | Two ordinary uses: a transcript ("this steady, connected way of teaching", about the progression) and a handwriting tip in K 2; neither is a title or a tool |
| "Balanced Equations" | His tools list (name only, `site-map.md`) and ordinary prose in K 3 and G1 4 texts; no word in common with our name |
| "What is 3 plus 2?" | No hit. His workshop has "What's 10 plus one?" (Bethlehem workshop): the same plain shape of question, with other numbers |
| "True, or false? 3 plus 2 is the same as 4." and "True. 3 plus 2 is the same as 5." | No hit as sentences. "true or false" is his wording of the lesson (K 3, K 7, K 9, G1 2, G1 12 and others) and "is the same as" is his reading of "=": **words of his teaching, in sentences of ours** |
| "False. 3 plus 2 is 5. 5 is not the same as 4." | No hit ("not the same as" appears once, in a notes file about something else) |
| "Let's look together." | No hit |
| "Next one." | The phrase "next one" is in his workshops as ordinary speech ("Let's do the next one"); our line is the one every game already uses |
| "It's 5. 3 plus 2 is 5." and "3 plus 2 is the same as what, plus 1?" | No hit |

The keys' words "True" and "False" are his buttons' words and the common words of the lesson; the owner has this as open decision 3 on the design page. The worked example on the design page, `3 + 2 = 4`, is the very statement drawn in K 3 image 11, and `7 + 6 = 5 + 6` is the statement drawn in G1 4 image 06. A sum is not text, but the planner should not rely on these two statements as its examples.

Shared, and standard: ten frames, five frames, a scale for equal and unequal, "is the same as" for "=", the sum written under its side, and true or false. These are ordinary teaching tools.

## What this page could not check

- Every "look" row, because the screens do not exist; they are to be compared with his pictures once the game is built, and this page updated then.
- His "Balanced Equations" tool (name only) and the screens of any scale on his site. His scale pictures are stills in the teacher guide.
- The worksheet PDFs, for the names and lines above.
- The unit texts themselves (only the notes were read here).
- Whether a child can read the keys' small scale: nothing was tested with a child.
