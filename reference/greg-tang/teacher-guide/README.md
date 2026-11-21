# Teacher guide: Kindergarten to Grade 2

His teacher guide, extracted on 2026-11-19. Back to [reference/greg-tang](../README.md). The binding rules (reading only, nothing in `src/` or `public/`, no reproduction of his names, art, text or look) are in [ADR 0005](../../../docs/adr/0005-original-games-no-greg-tang-recreation.md) and [ADR 0010](../../../docs/adr/0010-his-teaching-is-the-reference.md).

## Source

One saved web page (MHTML, 107 MB) of the curriculum site's teacher guide. It holds all six grades, K to 5, with 12 units each and 1,075 pictures. It lives outside the repo, at `~/Claude/tang transcripts/1/teacher guide/Tang Math - Teacher Guide g1u1.mhtml` ("g1u1" is only the unit that was on screen when it was saved).

Never commit it. It is large, and its page header carries the owner's account details. `extract.py` takes only the unit sections, so the extracted files carry none of that; this was checked by search.

## What is here

| Path | Contents |
| --- | --- |
| [`grade-k/`](grade-k/README.md), [`grade-1/`](grade-1/README.md), [`grade-2/`](grade-2/README.md) | One folder per grade: a `README.md` index and `unit-01` to `unit-12`. |
| `grade-N/unit-NN/text.md` | The unit's text, converted from the page and not edited. |
| `grade-N/unit-NN/imageNN.png` | The unit's pictures, bytes unchanged. |
| `grade-N/unit-NN/notes.md` | What the unit teaches and shows, with a "Checked" section at the end. |
| [`puzzles.md`](puzzles.md) | Catalog of the puzzle mechanics across the three grades. |
| [`grade-2/digest.md`](grade-2/digest.md) | A digest of the Grade 2 notes in our words, against our skills and grade caps (made 2026-11-20 for issue #124; no picture opened). |
| [`grade-2/picture-check.md`](grade-2/picture-check.md) | The record of opening all 173 Grade 2 pictures against the notes, 2026-11-21, and every note it corrected. |
| `extract.py` | The extraction script. |

Extracted: Kindergarten (160 pictures), Grade 1 (191), Grade 2 (173). Not extracted: Grades 3, 4 and 5 (162, 184 and 205 pictures).

## Extract more grades

From the repo root:

```
python3 -I reference/greg-tang/teacher-guide/extract.py "<path to the .mhtml>" reference/greg-tang/teacher-guide --grades 3,4,5
```

`--grades` takes a comma list of `k,1,2,3,4,5` (default `k,1,2`). Run it with `-I`: the page is untrusted data and is never executed. Reruns overwrite. The script assigns each picture to the unit block it sits in. In the source, some Grade 3 and Grade 5 picture addresses carry the wrong unit number; the output is still right, and the script prints the mismatches.

How the conversion was checked: stripped HTML and the Markdown match word for word, by count, for all 36 units. Four pictures were compared byte for byte with the live picture host and matched.

## How the notes were made and checked

1. For each unit, one agent read `text.md` in full and opened every picture, and wrote `notes.md`.
2. A separate agent checked the notes against the text and the pictures and corrected them in place. Each `notes.md` ends with a "Checked" section saying what was checked and what was changed. The checker did not re-open every picture; the section says which it did.
3. A grade index was built from the twelve checked notes. It adds no new reading of the pictures.

| Grade | Claims | Corrections |
| --- | --- | --- |
| Kindergarten | about 830 | 17 |
| Grade 1 | about 880 | 57 |
| Grade 2 | about 1,500 | 24 |

Most corrections were small counts in busy pictures and over-strong wording. No wrong strategy order was found. This is a second reading, not proof: a picture the checker did not re-open may still hold a miscount.

### When a unit's notes are complete

A unit's notes are complete when every picture they describe has been opened and the result is recorded in a `picture-check.md` in the grade folder beside them, as [Grade 2's](grade-2/picture-check.md) is. A grade index, digest or map built on notes without that record says so in its first line. Step 1 above left no record of the pictures it opened, and the Grade 2 digest was written without opening any, so all 173 Grade 2 pictures had to be opened afterwards to trust it.

- Grade 2 has the record (2026-11-21, all 173 pictures).
- Kindergarten and Grade 1 have none. Each unit's `Checked` section names the pictures the second agent re-opened: in Grade 1, every picture for units 1, 2, 3, 8, 9 and 12, and listed pictures or entries for the rest; in Kindergarten, the pictures listed for each unit, never stated as all.

## Known weaknesses of the source

- The alt text is often wrong about what a picture shows.
- Some pictures sit beside the wrong paragraph.
- Some answer keys are wrong.
- Ten-frame fill order and frame layout differ between units, and even between lessons of the online tool.

The notes describe the pictures themselves and report disagreements without picking a winner. Do not choose one for him: if a game depends on a disagreement, record it in the game's teaching page.

## Add a grade's notes the same way

1. Extract the grade (above). Check that 12 unit folders appear and the picture count matches the figure above.
2. For each unit, write `notes.md` after reading `text.md` in full and opening every picture, and record each picture in the grade's `picture-check.md` (above). Use these sections, in this order, as in [grade-1/unit-01/notes.md](grade-1/unit-01/notes.md): a title line, then `What the unit teaches`, `Lesson sequence`, `Methods and strategies`, `Pictures`, `Brain Builders (puzzles)`, `Online tools and buttons named`, `Words`, `Differentiation and what to look for`, `Evidence on open questions`, `Unclear, odd or surprising`, `Checked`. Mark readings that are not stated or shown as inferred. Name strategies, models and puzzles as he does, in the notes only.
3. Have a different agent check each `notes.md` against `text.md` and the pictures, correct it in place, and fill in `Checked`: what was checked, what was not, and how many corrections.
4. Write the grade's `README.md` from the checked notes, following [grade-1/README.md](grade-1/README.md): year at a glance, progression, strategies and routines, models, puzzles, words, evidence on open questions, cautions. Say that notes win over the index.
5. Add the grade's puzzles to [`puzzles.md`](puzzles.md): new mechanics, and the grade's units under mechanics that already exist. Update its counts and its growth and gaps sections.
6. Update the lists in [reference/greg-tang/README.md](../README.md) and in this page (grades extracted, picture counts, correction counts).
7. Search the new files for account details before anything is committed.
