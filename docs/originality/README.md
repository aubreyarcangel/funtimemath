# Originality check

[ADR 0005](../adr/0005-original-games-no-greg-tang-recreation.md) says every game is original: ten frames, number bonds, make-10 and bar models are generic teaching and may be used, but Greg Tang's named puzzles and worksheet layouts are not recreated, and our names must not echo his. It also says the check is written down here, one page per game. This is that check, run on 2026-11-11 for the three built games. Each game page compares name, mechanic and layout against every named puzzle or worksheet type in the shared material, and against every named game or tool he mentions in the transcripts.

Pages: [Flash frame](flash-frame.md), [Bond builder](bond-builder.md), [Make-ten mover](make-ten-mover.md).

## Material it was run against

All of it is under `reference/greg-tang/`, shared by the owner (ADR 0005, "Reference materials"). Every PDF page was looked at as an image, not only as text. The text layer of the PDFs is garbled, so nothing rests on it. Every transcript was read in full. The transcripts are auto-captioned and have recognition errors.

| Folder | Files | What they are |
| --- | --- | --- |
| `kindergarten-worksheets/` | `02tt10.pdf`, `02tt20.pdf`, `02tt30.pdf`, `02ww10.pdf` | Tangy Tuesday packs 1 to 3 and Wordy Wednesday pack 4, week 2, grade code K. Each has a cover page then one page per puzzle (5 puzzles in a pack). |
| `grade-1-worksheets/` | `02tt11.pdf`, `02tt21.pdf`, `02tt31.pdf`, `02ww11.pdf`, `01ww11.pdf` | The same four packs for grade 1 (grade code A), week 2, plus Wordy Wednesday pack 4, week 1. |
| `transcripts/` | `Downingtown_Parent_K-2_Workshop_transcript.md`, `K-1_Essentials_PM_transcript.md`, `PD_K-2_Intervention_and_Enrichment_AM_transcript.md`, `PD_Manipulatives_and_Models_Short_Clip_transcript.md`, `Parent_Workshop_K-1_Bethlehem_transcript.md` | Five workshops: two for parents, three for teachers. |

The pages cite files by folder and name, with a page number for a PDF or a short locating phrase for a transcript. The worksheet pages are described in my own words. Nothing of his is copied here.

### What the worksheets contain

Tangy Tuesday puzzles: DigiCross, Snake, NumTanga, Kakooma, Equato (pack 1); Word Search, Maze, Digit Detective, Number Buddies, Square (pack 2); Tang-A-Row, Gridlock, Shape Up, Pictarithms, Mystery Numbers (pack 3). Wordy Wednesday: Riddle Puzzles, Who Am I?, Split Decision, Fill in the Blank, More or Less (pack 4). All are paper puzzles with a name box and a small table giving the pack, grade code and week, a title in his style, and a line "Step-by-step examples at" his site.

### Named items in the transcripts

His own tools and lessons, as he describes them while demonstrating: a subitizing tool with a "quick images" setting (flash a picture for a chosen time, ask how many, ask how many more to the next ten); lessons called "Shift left with 10 frames", "Shift left with a number bond", "Shift within 50" and "Shift 10 pro"; NumTanga, Snake and Pictarithms (the same puzzles as on the sheets, shown online); a picture graph tool; a perimeter tool ("basic", "pro"); a Cuisenaire-rod tool, a base-ten block tool and a disc tool; a ten frame manipulative. He also names Tangy Tuesday and Wordy Wednesday, his picture books, and a March math event.

## What it could not cover

- **Ten Frame Mania** was checked later the same day from one tutorial screenshot the owner shared (`reference/greg-tang/online-games/`): clear against Flash frame; see [flash-frame.md](flash-frame.md).
- **Breakapart** was checked the same day from four screenshots: generic overlap only, with one layout to keep away from; see [make-ten-mover.md](make-ten-mover.md).
- **Math Limbo** (its "Subitize within 10" mode) was checked the same day from four screenshots: generic overlap only, and the closest of his games to Flash frame; see [flash-frame.md](flash-frame.md).
- **Numskill** was checked the same day from three screenshots: clear; see [make-ten-mover.md](make-ten-mover.md).
- **What is still unseen.** The screens of his "Shift left" lessons and of his subitizing tool (both only described aloud in the transcripts), and any game of his not named above (Kakooma as an app, Minus Mania, Funny Numbers and so on), are not shown, played or described in any of the files. Ten Frame Mania, Breakapart, Math Limbo and Numskill are known only from the screenshots listed above, not played. No game page implies more than that was checked. To settle the rest the owner would need to play each and compare it with our screens.
- **His online tools are known only from what he says aloud.** The subitizing tool and the Shift lessons are described in the transcripts but never seen. Their screens, timing, wording and layout cannot be compared. The game pages say which pairs this leaves open.
- **Worksheets are a sample.** The sheets are one week of the grade K and grade 1 packs (week 1 only for Wordy Wednesday, grade 1). Other weeks and other grades may hold puzzle types not seen here.
- **Layout was compared by eye** against screenshots of the games (Flash frame, Bond builder, Make-ten mover, hub) and the picture code in `src/pictures/` and `src/app/styles.css`, not against pixels. The screenshots were taken before this check and may not show every stage of every game.
- **Names are checked against the material only.** The check did not search the web, trademark records or the app stores.
- **Games not built yet** (design.md, "Later") are not covered. Each needs its own page here in the branch that adds it.

## Summary

| Game | Name | Mechanic | Layout | Verdict |
| --- | --- | --- | --- | --- |
| [Flash frame](flash-frame.md) | clear | generic overlap; one pair for the owner (his subitizing tool, known only from what he says) | generic overlap only against every sheet; his tool's screen not seen | **close: owner should look** (subitizing tool only); generic overlap only against every worksheet |
| [Bond builder](bond-builder.md) | clear | the join is the same task as his kindergarten Mystery Numbers (two parts to an empty total); kept, owner decision 2026-11-11, under ADR 0010's rule on standard notation | the standard joined bond, used as he uses it; none of the Mystery Numbers page's layout (grid, hands, title) | **same task, kept by owner decision**; generic overlap only otherwise |
| [Make-ten mover](make-ten-mover.md) | clear | generic overlap; one pair for the owner (the Shift lessons, known only from what he says) | generic overlap only against every sheet; his Shift screens not seen | **close: owner should look** (Shift lessons only); generic overlap only against every worksheet |

"Close: owner should look" here does not say a rule was broken. Every shared element is generic teaching the ADR allows. It says that a specific sequence we use matches a tool of his that was described but never seen, so the material cannot rule it out. The exact places are in the "For the owner" section of each game page.

Verdict words, as in the task: **clear**; **generic overlap only**; **close: owner should look**; **cannot tell from this material** (with what would settle it).

## Repeating the check

A new game, or a change to the pictures, equation formats, pads or names of a built game, gets a new or updated page here in the same branch (ADR 0005). Material added to `reference/greg-tang/` later should be read and the pages updated.
