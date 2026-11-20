# Originality check

[ADR 0005](../adr/0005-original-games-no-greg-tang-recreation.md) says a game may follow his games and lessons closely, in what it teaches and how it plays, and that a design is never made different from his only to be different: a difference has a reason, which since 2026-11-19 may be learning-science evidence ([ADR 0010](../adr/0010-his-teaching-is-the-reference.md), amended). What is still not reproduced is his names and titles, his artwork and characters, his written text and worksheet pages copied as they are, and the look of his screens; and his name stays out of the product. The check is for two things, written down here one page per game: **which of his games, lessons, tools and worksheet puzzles ours follows, and how closely**, and **that the four things above are not reproduced**, each checked against the screenshot or page named. Ten frames, number bonds, make-10 and bar models are generic teaching and may be used. This is the check, first run on 2026-11-11 under the stricter earlier rule and rewritten the same day for the amended rule. Each game page compares against every named puzzle or worksheet type in the shared material, every named game or tool he mentions in the transcripts, and the four online games seen in screenshots.

Pages: [Flash frame](flash-frame.md), [Bond builder](bond-builder.md), [Make-ten mover](make-ten-mover.md), [Match maker](match-maker.md). The restyle's art and names (not a game): [restyle.md](restyle.md). The flight and the Sky Tiger (not a game): [sky-tiger.md](sky-tiger.md). The constellations and My sky (not a game): [constellations.md](constellations.md).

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

- **Seen only in screenshots, not played**: Ten Frame Mania (one tutorial screenshot), Breakapart (four), Math Limbo's "Subitize within 10" mode (four) and Numskill (three), all in `reference/greg-tang/online-games/`. No game page implies more than that was checked. Breakapart's Make 10 question was not seen.
- **Still unseen**: the screens of his "Shift left" lessons and of his subitizing tool (both only described aloud in the transcripts), and any game of his not listed above (Kakooma as an app, Minus Mania, Funny Numbers and so on) and the other modes of Math Limbo. Their screens, timing, wording and layout cannot be compared; the game pages say which pairs this leaves open. To settle them the owner would need to share screens or play each and compare. (2026-11-19: his teaching tool's lessons, his subitizing and "Shift left" ones among them, are now recorded step by step in words, `reference/greg-tang/online-tools.md`, with two pictures of its screens in his teacher guide, and four of his games were played, `online-games/notes.md`. No images of the live screens were kept. The game pages below have not yet been rechecked against them.)
- **Worksheets are a sample.** The sheets are one week of the grade K and grade 1 packs (week 1 only for Wordy Wednesday, grade 1). Other weeks and grades may hold puzzle types not seen here.
- **Look was compared by eye** against screenshots of the games (Flash frame, Bond builder, Make-ten mover, hub) and the picture code in `src/pictures/` and `src/app/styles.css`, not against pixels. The screenshots were taken before this check and may not show every stage of every game.
- **Names are checked against the material only.** The check did not search the web, trademark records or the app stores.
- **Games not built yet** (design.md, "Later") are not covered. Each needs its own page here in the branch that adds it.

## Summary

Verdicts: **follows closely** = same teaching and same play as far as the material shows; **follows** = the same method, skill or question, played our way; **same task** = the same question asked; **different skill** = nothing of his to follow. "Not reproduced" means checked against the page or screenshot named, and nothing of the four was found in ours. Where a row says "cannot tell", the screen was never seen. (2026-11-19: his teaching tool's screens are now recorded in words, rules Q24, settled; a "cannot tell" row still means the screen was not seen when that page was written. The game pages below have not yet been rechecked against the new record.)

| Game | What it follows of his | Names and titles | Artwork and characters | Written text | Look of the screen |
| --- | --- | --- | --- | --- | --- |
| [Flash frame](flash-frame.md) | **Follows closely** his subitizing tool (a flashed frame, "how many" then "how many more", predict then check; known from what he says). **Follows** the question of Math Limbo's subitizing mode, and the ten frame of his worksheets. Ten Frame Mania and the other puzzles: different skills | not reproduced | not reproduced; his subitizing tool's pictures cannot be told | not reproduced; his subitizing tool's wording cannot be told | not reproduced; his subitizing tool's screen cannot be told (not seen) |
| [Bond builder](bond-builder.md) | **Same task** as his kindergarten Mystery Numbers (two parts to an empty total), kept by owner decision 2026-11-11. **Follows closely** his bond and his concrete-bond-equation method; **follows** equal groups, the idea of Breakapart and Fill in the Blank | not reproduced | not reproduced | not reproduced (his phrasing of the questions is followed, as allowed) | not reproduced: the page's grid, hands and title are not taken; the joined bond is standard notation |
| [Make-ten mover](make-ten-mover.md) | **Follows closely** his "Shift left with 10 frames" lesson (known from what he says), the make-10 strategy, and the next ten. **Follows** his subtraction ways and the idea of Breakapart's Make 10. Numskill, Shift within 50 and the puzzles: different skills | not reproduced | not reproduced; the Shift screens cannot be told | not reproduced; the Shift screens' wording cannot be told | not reproduced; the Shift screens cannot be told (not seen) |
| [Match maker](match-maker.md) | **Follows closely** his order of comparing questions (KE) and his two ten frames compared by their fives and the extra (BW). **Follows** his More or Less sheets' rows matched one to one with the extras circled, except that the game, not the child, draws the matching | not reproduced (his sheets are titled "More or Less") | not reproduced | not reproduced | not reproduced; his comparing tool cannot be told (not seen) |

The two things left open are both about screens not seen when the pages were written: his subitizing tool (Flash frame) and his "Shift left" lessons (Make-ten mover). (2026-11-19: both are now recorded in words, rules Q24, settled; the game pages have not yet been rechecked against that record, so these two stay open until they are.) Neither says a rule was broken. Following their teaching and play is allowed; what remains is that their look cannot be compared, so "not reproduced" cannot be confirmed for those two screens.

Verdict words on the game pages for each of the four things: **not reproduced**; **cannot tell from this material** (with what would settle it).

## Repeating the check

A new game, or a change to the pictures, equation formats, pads or names of a built game, gets a new or updated page here in the same branch (ADR 0005). Material added to `reference/greg-tang/` later should be read and the pages updated.
