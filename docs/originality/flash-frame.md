# Originality check: Flash frame

Game: a frame of counters flashes, then hides; the child says how many, then how many more make 5, 10 or 20 (teens: how many). Stages: counters, blank, numerals, missing (`7 + ☐ = 10`), and fast (within 5 only). How it teaches: [../teaching/flash-frame.md](../teaching/flash-frame.md). Checked 2026-11-11 against `reference/greg-tang/` (file list and limits in [README.md](README.md)), and rewritten the same day for the amended [ADR 0005](../adr/0005-original-games-no-greg-tang-recreation.md) ("How close a game may be"). Paths below are inside that folder.

The page records two things. **(a) What ours follows of his, and how closely**, in what it teaches and how it plays. Following him is a good thing. **(b) That four things are not reproduced**: his names and titles, his artwork and characters, his written text and worksheet pages copied as they are, and the look of his screens. Each is checked against the page or screenshot named.

What ours shows: a five frame (one row of five wells) or a ten frame (two rows of five), with solid teal counters filling the top row first, on a white panel; two ten frames side by side for teens and 11 to 19; ten ten frames in two rows of five for kindergarten quantities past 20 (section below); on a phone held upright, both stacked (section below); a row of number keys under it (the tens and ones pad past 20); after a right answer an equation strip ("7 + 3 = 10") with the character. The missing stage is a single equation with an empty box. (Code: `src/pictures/layout.ts`, `src/pictures/render.ts`.)

## (a) What ours follows

Verdict words: **follows closely** (same teaching and same play, as far as the material shows); **follows** (the same method or skill, played our way); **different skill** (nothing of his to follow); **not seen** (known only from what he says aloud).

| His item | Where | What his does | What ours does, and how close | Verdict |
| --- | --- | --- | --- | --- |
| His subitizing tool, "quick images" setting | `transcripts/PD_K-2_Intervention_and_Enrichment_AM_transcript.md` (the stretch on "subitize total" and "quick images"); `K-1_Essentials_PM_transcript.md` (near "subitizing tool", "tons of practice"); `PD_Manipulatives_and_Models_Short_Clip_transcript.md` (nine cubes seen for a moment) | Flashes a picture for a time he sets (1 second, half a second); asks how many first, then how many more make the next ten ("you really should be getting to both"); on ten frames, shapes, emojis or plain circles; the picture stays up the third time so the class can talk. Separately he asks children to say what they will see before a move is shown ("predict, then do it"). | The same: a flashed frame, "how many" then "how many more make 5, 10 or 20", predict then check. Ours starts the flash at about 3 seconds and steps toward 0.5 seconds as accuracy holds (his figures are 1 and 0.5; the 3 s start is our judgement, in the teaching page's "not yet agreed"). The answer is never timed. | **follows closely**; **not seen** (his screen is only described) |
| Math Limbo, "Subitize within 10" | `online-games/math-limbo-*` (four screenshots) | See the Math Limbo section below. | See below. | **follows** (the question) |
| Ten Frame Mania | `online-games/ten-frame-mania-tutorial.png` | See the Ten Frame Mania section below. | See below. | **different skill** (the child builds a number; ours reads one) |
| Fill in the Blank (grade K) | `kindergarten-worksheets/02ww10.pdf` p4 | A number bank, then a static ten frame with fruit pictures in the top row; the child writes how many. Nothing flashes, nothing hides, no "how many more". | Counting a quantity on a ten frame, top row first, as ours does. | **follows** (the ten frame, top row first) |
| Equato (grade K) | `kindergarten-worksheets/02tt10.pdf` p6 | The child draws circles into a row of five boxes to show a numeral. Production, not recognition. | The child reads a quantity that is already drawn. | **follows** (the row of five) |
| NumTanga | `02tt10.pdf` p4; `grade-1-worksheets/02tt11.pdf` p4 | Cards with the same number shown four ways (numeral, fingers, ten frame, dice or word); the child writes the value that matches between neighbouring cards. | One quantity, one picture; no matching across representations. | **different skill** |
| Maze (grade K) | `kindergarten-worksheets/02tt20.pdf` p3 | A grid mixing numerals, fingers, ten frames and dice; the child circles all that show 1 and traces a route. | No grid, no route. | **different skill** |
| More or Less | `02ww10.pdf` p5; `grade-1-worksheets/02ww11.pdf` p5, `01ww11.pdf` p5 | Picture graph of two or three rows of icons; the child counts each, then says how many more or fewer, or how many in all. | "How many more" means more to reach 5, 10 or 20, not a comparison of two rows. Comparing two amounts is not built (teaching page, "Not built yet"). | **follows** (the words "how many more"); comparing is **not built** |
| Missing-number equations: Tang-A-Row, Equato (grade 1), Square | `02tt30.pdf` p2; `02tt31.pdf` p2; `02tt11.pdf` p6; `02tt21.pdf` p6 | Equations with blanks, filled from a bank of digits used once, or a crossword-style grid. | One equation, one box: the same idea of an equation with a gap. | **follows** (the equation with a gap only) |
| All other puzzle types (DigiCross, Snake, Kakooma, Word Search, Digit Detective, Number Buddies, Gridlock, Shape Up, Pictarithms, Mystery Numbers, Riddle Puzzles, Who Am I?, Split Decision) | PDFs, as listed in README | Word clues, route puzzles, sums of other numbers, bonds in shapes, riddles. | None flashes a picture, uses a ten frame to ask for the missing amount, or asks how many more to 5, 10 or 20. | **different skill** |
| His other online games | not in the material | Not mentioned in any file. | | **not seen** |

## (b) Not reproduced

### Name

| His item | Where | Compare | Verdict |
| --- | --- | --- | --- |
| Every worksheet title (DigiCross, Snake, NumTanga, Kakooma, Equato, Word Search, Maze, Digit Detective, Number Buddies, Square, Tang-A-Row, Gridlock, Shape Up, Pictarithms, Mystery Numbers, Riddle Puzzles, Who Am I?, Split Decision, Fill in the Blank, More or Less) | PDF cover pages and page headings | None contains "flash" or "frame". | not reproduced |
| His subitizing tool, "quick images" setting | `transcripts/PD_K-2_..._AM_transcript.md` | He says "subitize" and "quick images". We say "Flash frame". "Frame" is the ordinary word for a ten frame, which he also uses. | not reproduced |
| Ten Frame Mania | screenshot | "Frame" is the shared word, from "ten frame". Nothing else is shared. | not reproduced |
| Math Limbo | screenshots | No shared word. | not reproduced |

### Artwork and characters

| His item | Where | Compare | Verdict |
| --- | --- | --- | --- |
| Worksheets | the PDFs | Emoji fruit as counters, hand pictures, small cards. Ours is plain round counters in one colour, in our own scene with our own characters. | not reproduced |
| Math Limbo | `math-limbo-*` | Everyday pictures in the frame (cats, cars, bats in the screenshots), ten blue pins. None in ours. | not reproduced |
| Ten Frame Mania | tutorial screenshot | A red numbered ball, a pointing hand, a maze, a lock icon. None in ours. | not reproduced |
| His subitizing tool | not seen | Counters described as circles. Nothing about its pictures or characters. | cannot tell from this material (would be settled by seeing his subitizing tool's screen) |

### Written text

| His item | Where | Compare | Verdict |
| --- | --- | --- | --- |
| Worksheet instructions and the line pointing to his site | the PDFs | No sentence of any sheet is in the product. | not reproduced |
| Ten Frame Mania's instruction ("Show every number on the ten frame before a ball makes it through the maze") and its "Tutorial" heading | `ten-frame-mania-tutorial.png` | Not used. | not reproduced |
| Math Limbo's start screen: "Subitize within 10" and "START" | `math-limbo-1-subitize-start.png` | Not used. The other three screenshots carry no written text. | not reproduced |
| The words said to the child | transcripts | Our questions use his short teaching phrases ("How many?", "How many more make 10?", "What goes with 7 to make 10?", "A 10 and a 4 is called 14"). ADR 0005 allows following the words said to the child; they are not copied worksheet or screen text. | follows (allowed) |
| His subitizing tool | not seen | Its on-screen wording is not in the material. | cannot tell from this material |

### The look of the screen

| His item | Where | What his looks like | What ours looks like | Verdict |
| --- | --- | --- | --- | --- |
| Ten frame on a worksheet | `02ww10.pdf` p4; `02tt10.pdf` p4; `02tt20.pdf` p3 | Two rows of five black-outlined boxes, dots or fruit in the top row first, small, inside a card or above a line of text. | Two rows of five soft wells in a dark-rimmed board, solid teal counters, the largest thing on the screen. | not reproduced (the ten frame, rows of five and top row first are the standard tool) |
| Five-box row | `02tt10.pdf` p6 | Five large empty squares in a row beside a numeral in a grey circle. | A five frame: one row of five wells in the same board as the ten frame. | not reproduced |
| Two ten frames | `02tt11.pdf` p4 (cards for the larger numbers) | Two frames stacked vertically inside a small card. | Two frames side by side, the first filling first. On a phone held upright only, one above the other (below). | not reproduced |
| Fruit in the top row with "How many [fruit]?" under it | `02ww10.pdf` p4 | Emoji fruit as counters; a line to write the answer on. | Plain counters; the answer is tapped on a pad. | not reproduced |
| Equation with a box | `02tt30.pdf` p2; `02tt11.pdf` p6 | Blank lines or grid cells. | `7 + ☐ = 10` in a strip. | not reproduced (a standard equation) |
| Answer pad, celebration strip, character, scene | not in the material | no counterpart | ours only | not reproduced |
| His subitizing tool's screen | not seen | He says his frames are horizontal, filled top row first, circles drawn as counters (`PD_K-2_..._AM`: "circle discs on paper"; the "five frame on top" talk in `PD_Manipulatives_..._Short_Clip`). Nothing about the rest of his screen. | as above | cannot tell from this material (would be settled by seeing his subitizing tool's screen) |

## Ten Frame Mania (checked 2026-11-11 from one screenshot)

The owner shared one screenshot of its tutorial: `reference/greg-tang/online-games/ten-frame-mania-tutorial.png`. Nothing was played.

| | His game, as the screenshot shows it | Flash frame | Verdict |
| --- | --- | --- | --- |
| Follows: what the child does | Builds each number: numbered balls roll through a maze, and the child must show every number on an empty ten frame by tapping its boxes before a ball gets through | Reads a number: a filled frame is shown briefly, the child says how many and then how many more make 10, on a number pad | **different skill**: build against a moving ball, against recognise from a short look. Nothing here is withheld to be different; no game of ours builds a number on an empty frame yet |
| Follows: time | The ball's progress through the maze is a time limit on the answer | Only the picture's display time shrinks; answers are never timed | differs for a rule elsewhere in this repo: answers are never timed |
| Name | Ten Frame Mania | Flash frame | not reproduced |
| Artwork and characters | A red numbered ball, a pointing hand, a lock icon | None | not reproduced |
| Written text | "Show every number on the ten frame before a ball makes it through the maze."; "Tutorial" | None used | not reproduced |
| Look | A spiral-notebook page with a yellow margin: a blue maze on the left, a grey panel on the right with an empty ten frame to tap, and a lock control | A ten frame in a white panel over the child's world, with a number pad along the bottom | not reproduced |
| Shared | A ten frame in two rows of five | The same | the standard tool |

Limit: this is one tutorial screen. How the game plays after the tutorial, its scoring and its later screens were not seen.

## Math Limbo, "Subitize within 10" (checked 2026-11-11 from four screenshots)

The owner shared four screenshots of this mode: `reference/greg-tang/online-games/math-limbo-*`. Other modes of the game were not seen. Nothing was played.

| | His game, as the screenshots show it | Flash frame | Verdict |
| --- | --- | --- | --- |
| Follows: what the child does | A ten frame holds some pictures (cats, cars, bats). Ten numbered pins stand in a triangle, like bowling pins. The child taps the pin that says how many. A pin that has been used is gone, so each number from 1 to 10 comes up once, and a row of marks along the top keeps a tally, one of them red | A frame of counters shows for a short time and is then hidden. The child says how many on a number pad, and then how many more make 10 | **follows** the question: "how many?" of a ten frame, which is subitizing on a ten frame. Not in ours: each number once per round and a tally. Nothing in the amended rule keeps these away; they are play, and whether to follow them is a teaching question for the teaching page, not a reason to be different. Not in his screenshots: the short look, the second question and the stages that shape ours |
| Is the picture flashed? | Not known. The frame is in view in every screenshot while the pins can be tapped | The picture is hidden before the answer, except at the counters stage for "how many more" | cannot tell from screenshots |
| Name | Math Limbo | Flash frame | not reproduced |
| Artwork and characters | Cats, cars and bats in the frame; blue pins | Round counters in one colour | not reproduced |
| Written text | "Subitize within 10" and "START" on the start screen; none in the other three | None used | not reproduced |
| Look | Two halves: a blue side with the ten frame on a white square, a grey side with ten blue pins in a triangle under a row of lines | One white panel with the frame across the child's world, a row of number keys along the bottom | not reproduced. If answer keys are ever laid out as a triangle of pins, that is his look; the play is allowed, the triangle is not reproduced |

This is the closest of his online games to Flash frame, because the question is the same one. Ours follows the question and is drawn in our own world.

## Quantities to 100 (checked 2026-11-11, issue #13)

Two kindergarten skills: ten ten frames flash with 21 to 99, the child says how many on the tens and ones pad; then the blank, numerals (30 + 7) and missing (30 + ☐ = 37) stages as the teens have them. Code: `src/pictures/frames-to-100.ts`, `src/pictures/frames-to-100-render.ts`, `src/games/flash-frame/`. His side is known only from `transcripts/PD_K-2_Intervention_and_Enrichment_AM_transcript.md` (auto-captions, garbled in places), where he describes his subitizing tool's range setting and flashes 63 and 82 for adults.

| | His, as the transcript describes it | Ours | Verdict |
| --- | --- | --- | --- |
| Follows: what the child does | A picture flashed for a time he sets (1 second by the end of kindergarten); his tool's range setting 20 to 50, later 50 to 100 (no grade named, circles in that passage); ten frames in the 63 and 82 flashes shown to adults; "how many", then "how many more" to the next ten; the picture stays up the third time | Ten ten frames flashed (3 s down to 1 s), 21 to 50 then 51 to 100, in kindergarten; "How many?"; the picture comes back and stays after a wrong first try | **follows** (the method, with judgement on the grade and the picture); "how many more" past 20 is not decided by the owner and not built |
| Name | "subitize", "quick images", his tool's levels ("C") | "Flash frame"; the skills are titled by what they teach | not reproduced |
| Artwork and characters | Not seen; he says he picks circles | Our round counters in our two colours, our world and character | not reproduced (cannot compare with a screen nobody has seen) |
| Written text | Not seen | Our own lines, written fresh: "Picture 30 and 7. What number is that?", "30 and 7 make 37." | not reproduced |
| Look | Not seen: how his frames are arranged is not in the material | Ten full-size frames in two rows of five on our white panel, top row of frames first, the empty frames in view | cannot tell from this material (would be settled by seeing his tool's screen); the arrangement is our judgement, chosen by the owner from our own mock-ups |
| Shared | Ten frames, full rows read at a glance, tens in one colour and ones in another | The same | the standard tools, and his teaching rules (R38 to R40, R45, R46) |

## On a phone held upright (checked 2026-11-15, issue #105)

Upright on a phone the two ten frames stand one above the other, and the ten frames to 100 in five rows of two frames filled a column at a time ([Interpretation 62](../app/62-wide-pictures-stacked-on-a-phone-held-upright.md); owner, 2026-11-14). His grade 1 card (`02tt11.pdf` p4) also stacks two frames, so the arrangement is shared, as the ten frame itself is: a standard way to set two frames on a narrow page. What is his to reproduce is not: ours keeps its own boards, wells, counters, colours and white panel, at the full size of the screen, with no card, no black outline, no fruit or dots and none of his text. Ten frames to 100 have no counterpart to compare (his flash tool's screen is not in the material). Name, artwork and written text are as above: nothing changes. **Not reproduced.**

## What this page could not check

Of his online games, Ten Frame Mania and one mode of Math Limbo have been seen in screenshots (above); Breakapart and Numskill are in [make-ten-mover.md](make-ten-mover.md). Any other game of his has not been seen. His subitizing tool is only described aloud, never shown, so its screen, artwork, wording and look cannot be compared. Worksheets are one week of the packs.
