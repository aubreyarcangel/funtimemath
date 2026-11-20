# reference/greg-tang: start here

Greg Tang's teaching material, kept for reading only. It is the reference for how every game teaches ([ADR 0010](../../docs/adr/0010-his-teaching-is-the-reference.md)). Read the rules below before you use anything here.

## Rules that bind this folder

- Nothing in `src/` or `public/` may use this material. It is kept here, for reading, and nowhere else.
- Do not reproduce his names and titles, artwork, written text or the look of his screens, and keep "Tang" out of the product ([ADR 0005](../../docs/adr/0005-original-games-no-greg-tang-recreation.md)).
- Follow his lesson and game designs closely in what a game teaches and how it plays. Record any deliberate difference in the game's teaching page; the owner must agree to it ([AGENTS.md](../../AGENTS.md)).
- Never commit the saved web page (`.mhtml`) the teacher guide came from. See [teacher-guide/README.md](teacher-guide/README.md).

## What is here

| Item | What it is | How it was made and checked |
| --- | --- | --- |
| [`transcripts/`](transcripts/) | 5 automatic-caption transcripts of his workshops and training sessions (parent workshops, K-1 essentials, K-2 intervention and enrichment, manipulatives and models). The captions garble some words. | Full text read, for [`docs/teaching/rules.md`](../../docs/teaching/rules.md). |
| [`kindergarten-worksheets/`](kindergarten-worksheets/) | 4 worksheet PDFs (`02tt10`, `02tt20`, `02tt30`, `02ww10`). | Every page read, for `rules.md`. Cite by file and page only. |
| [`grade-1-worksheets/`](grade-1-worksheets/) | 5 worksheet PDFs (`01ww11`, `02tt11`, `02tt21`, `02tt31`, `02ww11`). | Every page read, for `rules.md`. Cite by file and page only. |
| [`online-games/`](online-games/) | 12 screenshots (Break Apart, Math Limbo, NumSkill, Ten Frame Mania) and [`notes.md`](online-games/notes.md), a written record of how his games and lesson practice steps play, with a table of answers to Q17 to Q23. | Screenshots: each opened and looked at in full, one still of a moving game. `notes.md`: played 2026-11-19 in the owner's signed-in session over two passes (about 170 browser calls), described in words from the live screens; flash times were taken from page timestamps, not screenshots. It covers Break Apart, Math Limbo, NumSkill, Ten Frame Mania, the practice steps of K 25, G1 31, G1 41, G1 57 and K 79, NumTanga, Kakooma, and games opened but not answered. Its own labels are **seen** and **inferred**. Its "Not reached" and "Unclear" sections say what was not played. |
| [`teacher-guide/`](teacher-guide/) | The curriculum site's teacher guide for Kindergarten, Grade 1 and Grade 2 (36 units): unit text, 524 pictures, a notes file per unit, a grade index per grade, and `puzzles.md`, a puzzle catalog across the grades. Grades 3 to 5 are in the source but not extracted. | Text: full text read, unedited. Notes: written from the full text and every picture, then checked by a second agent. Details in [teacher-guide/README.md](teacher-guide/README.md). |
| [`site-map.md`](site-map.md) | Survey of the signed-in site: pages, lesson ranges, and the address patterns of the PDFs and videos. | Read-only, 2026-11-19, owner's own account. Marked **[seen]** (opened) or **[inferred]** (pattern assumed). Nothing was downloaded. |
| [`online-tools.md`](online-tools.md) | Step by step, how the online teaching tools move through selected lessons. | Walked one step at a time in the browser 2026-11-19, a screenshot per step, nothing downloaded and no score recorded. Lists the lessons opened and, under "Not reached", the rest. |
| [`open-questions-evidence.md`](open-questions-evidence.md) | Question by question, what the teacher guide notes, the online tools and the online games say about the rule book's open questions Q1 to Q24, with a proposed verdict for each, findings outside the questions, and conflicts inside his material. | Gathered 2026-11-19 from the notes files above; claims behind "settled" verdicts re-checked against unit `text.md` files and pictures. Proposes verdicts only; changes no rule. |

## Reading order for someone designing a game

1. The grade's `README.md` in [`teacher-guide/`](teacher-guide/): [K](teacher-guide/grade-k/README.md), [Grade 1](teacher-guide/grade-1/README.md), [Grade 2](teacher-guide/grade-2/README.md).
2. [`teacher-guide/puzzles.md`](teacher-guide/puzzles.md), to see which mechanics exist and how they grow.
3. The unit's `notes.md`, then its `text.md` and pictures.
4. [`online-tools.md`](online-tools.md), for how a lesson's screens step from concrete to pictorial to abstract.
5. [`online-games/notes.md`](online-games/notes.md), for how his games play.
6. [`docs/teaching/rules.md`](../../docs/teaching/rules.md) and the latest check in [`docs/fidelity/`](../../docs/fidelity/README.md), for what the repo has already taken from this.

Authority runs from the source text and pictures, to the unit notes, to the grade index, to `puzzles.md`. Where two disagree, the earlier one wins. Check anything a game depends on against `text.md` and the pictures, not the summaries.

## How far to trust it

- The source is not clean: its alt text is often wrong about what a picture shows, some pictures sit beside the wrong paragraph, some answer keys are wrong, and ten-frame fill order and layout differ between units and between lessons of the online tool. The notes report such disagreements without picking a winner.
- A screenshot or a walk-through shows one path through a game. Treat it as shown once unless the page says more.
- Anything marked **inferred** is reasoning, not something he said or showed.

## Not obtained

- The unit PDF booklets (student workbook, Problems of the Day, puzzle booklets, assessments; 12 PDFs per unit) and the videos. They sit behind the site sign-in, and the owner chose to skip them on 2026-11-19. [`site-map.md`](site-map.md) gives their address patterns.
- Grades 3, 4 and 5 of the teacher guide: in the source, not yet extracted.
- Most of the lesson tools in [`online-tools.md`](online-tools.md) and most game levels in [`online-games/notes.md`](online-games/notes.md): only the listed ones were opened.

## Extending it

Each new piece should say how it was made and checked, in the repo's source-label words (**full text read**, **observed**, **secondary summary**, **judgement**; see [`docs/teaching/README.md`](../../docs/teaching/README.md)), and must not claim more than was checked. No account details, no names of children.

Commit a digest an agent makes of this reference, or of the research in [docs/research/](../../docs/research/README.md), before the session ends: a cloud container's scratchpad is lost when the container is reclaimed.
