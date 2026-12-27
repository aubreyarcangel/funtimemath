# Originality check: Make-ten mover

Game: part of one number moves, as one group, to fill a ten; the child names the total (8 + 6 becomes 10 + 4). Skills: add across 10 (three ways: the second number broken, since issue #10 the first, and since issue #18 five and five, where nothing moves), subtract across 10 (three ways), how many more to the next ten, add across the next ten, and since issue #12 subtract a single digit across a ten within 100 (take to ten), and since issue #11 shift a ten within 50. The issue #12 rows were checked 2026-11-12 against the same material. Stages: counters, blank, numerals, missing. How it teaches: [../teaching/make-ten-mover.md](../teaching/make-ten-mover.md). Checked 2026-11-11 against `reference/greg-tang/` (file list and limits in [README.md](README.md)), and rewritten the same day for the amended [ADR 0005](../adr/0005-original-games-no-greg-tang-recreation.md) ("How close a game may be"). Paths below are inside that folder.

The page records two things. **(a) What ours follows of his, and how closely**, in what it teaches and how it plays. Following him is a good thing. **(b) That four things are not reproduced**: his names and titles, his artwork and characters, his written text and worksheet pages copied as they are, and the look of his screens. Each is checked against the page or screenshot named.

What ours shows: a ten frame holding the first number, its empty boxes in view, and the second number beside it in a dashed place. The other way (9 + 6, the 9 broken) swaps the two spots: the first number in its dashed place on the left, the second on the ten frame on the right. Five and five (9 + 6) puts each number on its own ten frame, side by side, and moves nothing: the two top rows turn the tens colour, and the work is two bonds beside three steps. The child says how many fill the ten; that group lifts and settles into the boxes, the frame turns the tens colour, and the child names the total. Within 100, each full ten is a small filled ten frame in a row along the top (a wider gap after the fifth) and one normal ten frame holds the ones. Subtracting uses two ten frames side by side, a dashed place for the counters taken, and plain covers. On a phone held upright these pictures stand one piece above the other (section below). A two-digit total is tapped on a tens row and a ones row. After a right answer an equation strip ("8 + 6 = 14") shows with the character. Code: `src/pictures/make-ten.ts`, `five-and-five.ts`, `take-across-ten.ts`, `tens-and-ones.ts` and their renderers, `src/games/shared/tens-ones-pad.ts`.

## (a) What ours follows

Verdict words: **follows closely** (same teaching and same play, as far as the material shows); **follows** (the same method or skill, played our way); **different skill** (nothing of his to follow, or not built); **not seen** (known only from what he says aloud).

| His item | Where | What his does | What ours does, and how close | Verdict |
| --- | --- | --- | --- | --- |
| Shift left with 10 frames (grade 1, add to 20) | `transcripts/PD_K-2_Intervention_and_Enrichment_AM_transcript.md` (near "Shift left with 10 frames"; "teach C"); `Parent_Workshop_K-1_Bethlehem_transcript.md` (the click-through "how many more makes 10" demo) | Two ten frames. A prompt asks how many to add to make 10; the counters that will move are highlighted; a click fills them in; then the child says how many more are left to add and gives "10 and n". A later lesson does the same with a number bond, then equations. | The same order: how many fill the ten, the group is highlighted (since issue #48: gold tiles under it, held 500 ms), it moves as one, then the total ("What's a 10 and a 4 called?"). Stages go counters, blank, numerals, missing. Two agreed differences (both numbers on screen before the first question; no "what do you hope I add") are listed in the teaching page. | **follows closely**; **not seen** (his screens are only described) |
| The make-10 strategy | `Downingtown`, `Bethlehem`, `K-1_Essentials_PM`, `PD_K-2_..._AM` transcripts | His central grade 1 strategy; he breaks the second number, and also teaches the other direction and five and five. | The same strategy, second number first; the other direction and five and five as later skills (rows below). | **follows closely** |
| The other direction (move four to the six) | `PD_K-2_Intervention_and_Enrichment_AM_transcript.md` (near "two different make 10" and "move those four down here"; auto-captions, garbled in places) | Said aloud while showing 9 + 6 on ten frames: rather than always moving to the bigger number (one to the nine), move four to the six, "breaking the nine apart into a five and a four". No screen of it is in the material. | `g1-add-across-10-other-way`: the first number broken and its part moved, as one group, to fill the second number's ten, with the first way's stages, help and work. His 6 sits on a second frame below the 9; ours stands beside it. Which number breaks is the owner's reading of the captions (teaching page). | **follows** (as far as captions show); **not seen** (no screen) |
| Five and five (the third strategy) | `PD_K-2_Intervention_and_Enrichment_AM_transcript.md` (near "third strategy" and "too lazy to move anything", and later "the five and five strategy"; auto-captions, garbled in places) | Said aloud over 9 + 6 on ten frames: "Do you see a 10? Where's the 10?", nothing moved, "there's a five and there's a five", the nine as five and four and the six as five and one; it needs "an extra number bond" and "an extra equation", and he teaches it because two-digit sums come next. No screen or page of it is in the material, and no layout of its bonds and equations. | `g1-add-across-10-five-and-five`: both numbers on ten frames, nothing moves, the two top rows turn the tens colour; the child says how many are in the bottom rows, then the teen; the work is the two bonds (9 as 5 and 4, 6 as 5 and 1) beside 5 + 5 = 10, 4 + 1 = 5, 10 + 5 = 15 (owner decision on the bonds beside the steps; the steps' form and layout are ours). Ours says where the ten is ("The top rows make 10.") instead of asking him "Where's the 10?" (teaching page) | **follows** (as far as captions show); **not seen** (no screen) |
| Shift within 50, Shift 10 pro | `Downingtown_Parent_K-2_Workshop_transcript.md` (near "shift within 50" and "shift 10 pro") | A regrouping lesson, described aloud: blocks, then the bond, then the numeral; 43 is 40 and 3, a ten shifted, 30 and 13; in the bond the child is told to cross the ten out and move it over (30 and 1 becomes 20 and 11). The "pro" version shows no bond and asks for the bond after the shift. No screen of either is in the material. | `g1-shift-a-ten` (issue #11 part A): the same two steps within 50, the same order of models (the tens and ones picture, the bond at the numerals stage, numerals only at the missing stage), asked in our way: a missing part on our pads, the ten written over in place in our own bond (the owner's choice of picture, 2026-11-12). | **follows closely** (what he says; his screens not seen) |
| Next ten and across it (37 + 8, 97 + 7, 56 + 6) | `Bethlehem` (the "37 plus" and "97 plus seven" stretch) | Makes the next ten when adding to a two-digit number. | The same skill: `g1-next-ten` and `g1-add-across-next-ten`. | **follows closely** |
| Subtracting across 10 | `Downingtown` (12 minus 5: take 2 then 3; take the top row; part and whole); `Bethlehem` (15 minus 6: take 5 then 1; or six as two groups of three); `PD_K-2_..._AM` (17 minus 9, including compensation) | Several ways, on ten frames; the make 10 strategy first. | Three ways, one skill each: take to ten (first), take from ten, missing part. No compensation and no groups of three (not built). | **follows** |
| Subtracting within 100 (25 − 6, 52 − 5, 84 − 9, 103 − 8) | `Parent_Workshop_K-1_Bethlehem_transcript.md` (near "25 minus six" and "84 minus") | Said aloud, no picture of it: after 15 − 6 on ten frames, "25 minus six ... A five and a one ... 25 going five is 20. What's 20 minus one? 19", and "What are you gonna take away first? Four. Then how much more? Five." for 84 − 9; "Kids shouldn't be counting down". | `g1-subtract-within-100`: the same method and his numbers' range (to 99; 103 − 8 is past our cap, owner decision), the ones taken first, then the rest from the ten, the work 25 − 5 = 20, 20 − 1 = 19 said as two steps. Ours does not ask "what do you take away first" (owner decision, 2026-11-12: one answer per question; that form is a separate ticket, #39). | **follows** (the method); **not seen** (no screen or sheet of it) |
| Snake (K and grade 1) | `kindergarten-worksheets/02tt10.pdf` p3; `grade-1-worksheets/02tt11.pdf` p3 | A winding chain of boxes joined by plus and minus steps; each empty box combines the two before it; the last box checks the answer. | One fact at a time. | **different skill** |
| Maze (grade 1) | `grade-1-worksheets/02tt21.pdf` p3 | A grid of sums and differences; circle those whose answer is 4. | No grid. | **different skill** |
| Fill in the Blank, Riddle Puzzles (grade 1) | `02ww11.pdf` p2 and p4; `01ww11.pdf` p2 and p4 | Add-to and take-from word problems; the answer's letters spell a riddle. | No story. | **different skill** |
| Tang-A-Row, Equato (grade 1) | `02tt31.pdf` p2; `02tt11.pdf` p6 | Make equations true from a bank of digits used once. | The missing stage is one equation, `8 + ☐ = 14`: the same idea of an equation with a gap, no digit bank. | **follows** (the equation with a gap only) |
| Mystery Numbers (grade 1) | `02tt31.pdf` p6 | Two-digit numbers made from three digits to fit clues such as "3 more tens than ones". | Place value as a clue puzzle; ours is not. | **different skill** |
| Kakooma (grade 1), Word Search, Digit Detective, Number Buddies, Square, Gridlock, Shape Up, Pictarithms, Who Am I?, Split Decision, More or Less | `02tt11.pdf`, `02tt21.pdf`, `02tt31.pdf`, `02ww11.pdf`, `01ww11.pdf` | Clue, search and sum puzzles. | None moves counters to make a ten. | **different skill** |
| Breakapart, Make 10 strategy | `online-games/breakapart-*.png` | See the Breakapart section below. | See below. | **follows** (the idea) |
| Numskill | `online-games/numskill-*` | See the Numskill section below. | See below. | **different skill** |
| Minus Mania, Funny Numbers, his other online games | not in the material | Not mentioned in any file. | | **not seen** |

## (b) Not reproduced

### Name

| His item | Where | Compare | Verdict |
| --- | --- | --- | --- |
| "Shift left with 10 frames", "Shift left with a number bond", "Shift within 50", "Shift 10 pro" | the two transcripts named above | His word "shift" names two different skills: "Shift left" (make-ten within 20, which ours follows) and "Shift within 50" and "Shift 10 pro" (regrouping, which `g1-shift-a-ten` follows). Ours is "mover". The skill has no title of its own in the product: the child hears "Shift a ten.", his ordinary teaching phrase said as a verb, as "break apart" is (R9, R19); the grown-up's list calls it "Shift a ten, within 50", a plain description, not his lesson title "Shift within 50" or "Shift 10 pro". "Make 10" is the ordinary name of the strategy, which he uses as everyone does. | not reproduced |
| Snake, and every worksheet title | PDF covers and headings | No title contains "make", "ten" or "mover". | not reproduced |
| Breakapart, Numskill | screenshots | Ours is "Make-ten mover". "Break apart" is his ordinary teaching phrase; our spoken help says it as a verb (rule book R9). It is never a title or a label in the product. | not reproduced |
| Minus Mania, Funny Numbers and his other online games | not in the material | Not mentioned in any file, so not checked. | cannot tell from this material (would be settled by seeing the list of his games) |

### Artwork and characters

| His item | Where | Compare | Verdict |
| --- | --- | --- | --- |
| Worksheets | the PDFs listed in [README.md](README.md) | His pages carry his hand pictures, fruit and shapes, a name box and a title in his style. Ours draws plain round counters in our own scene with our own characters (a dinosaur and a unicorn). | not reproduced |
| Breakapart | `online-games/breakapart-1-modes.png` to `-4-` | His logo: the word with a small three-dot bond mark in black and green, and a purple menu button. None of it is in ours. | not reproduced |
| Numskill | `online-games/numskill-*` | No pictures at all, only tiles. Ours has none like them. | not reproduced |
| The Shift tools | not seen | Described only: ten frames, highlighted counters. | cannot tell from this material (would be settled by seeing the Shift lessons' screens) |

### Written text

| His item | Where | Compare | Verdict |
| --- | --- | --- | --- |
| Worksheet instructions and the line pointing to his site | the PDFs | No sentence of any sheet is in the product. | not reproduced |
| Breakapart's four instructions and its box labels ("Double", "The rest") | `online-games/breakapart-1-modes.png`, `-3-` | None used. Ours labels its bond "total" and "part", his teaching words, not these labels. | not reproduced |
| Numskill's labels ("Set 1" to "Set 3") | `online-games/numskill-2-three-sets.png` | None used. | not reproduced |
| The words said to the child | transcripts | Our spoken lines use his short teaching phrases ("What goes with 8 to make 10?", "Break apart the 6 into 2 and 4", "A 10 and a 4 is called 14"). ADR 0005 allows following the words said to the child; they are not copied worksheet or screen text. | follows (allowed) |

### The look of the screen

| His item | Where | What his looks like | What ours looks like | Verdict |
| --- | --- | --- | --- | --- |
| Two ten frames | `02tt11.pdf` p4 (NumTanga cards) | Small frames stacked vertically in a card. | Side by side, the first filling first; the move goes between a frame and a dashed place. On a phone held upright only, one above the other (below). | not reproduced (the ten frame itself is the standard tool) |
| Tens and ones, within 100 | `02tt11.pdf` p4 (NumTanga, base-ten pictures); transcripts (`K-1_Essentials_PM`: base-ten blocks, discs; `PD_K-2_..._AM`: tens and ones in one colour each) | On paper, tens drawn as stacked ten frames; in the transcripts, base-ten blocks and discs, one colour for tens and one for ones. | Small filled ten frames in a row with a gap after five, and one ten frame for the ones; tens colour purple, ones teal. | not reproduced. The colour rule is his teaching advice, credited in design.md, not a worksheet look. His place value tool's screen is not in the material. |
| A two-digit answer | `02tt31.pdf` p6 | An answer box split into two cells, tens and ones, written by hand. | A tap pad with a tens row (10 to 90) and a ones row (0 to 9) and a readout ("90 and 4"). | not reproduced |
| The other way's picture (9 + 6) | no counterpart (no screen; PD only says "move those four down here") | Described only: the 6 on a frame below the 9. | The 9 in a dashed place on the left, the 6 on a ten frame on the right; the 9's four carried across as one group. Our own first-way picture with its two spots swapped. No name, label or text of his; "Break apart" only as a verb in a spoken line, as before. | not reproduced |
| Five and five's picture and work (9 + 6) | no counterpart (no screen or page; PD only describes it aloud) | Described only: ten frames, "a five and ... a five", bonds and equations written by the teachers. | Two of our own ten frames side by side, the two top rows in our tens colour once seen, the bottom rows' counters ringed after a miss; on our celebration card or panel, our round bonds side by side and three written steps. No name, label or text of his; the strategy is not named to the child. | not reproduced |
| Subtracting picture | no counterpart | Sheets are static; transcripts describe crossing off counters. | Two ten frames, a dashed place for the taken counters, covers. | not reproduced |
| Subtracting within 100's picture (issue #12) | no counterpart (no screen or sheet subtracts past 20 in the material) | Described only: "25 minus six" said aloud after 15 − 6 on ten frames. | Our own tens and ones picture (small filled ten frames in a row, one working frame), our dashed place beside it, a small ten coming down to the working frame, our plain cover; the work on our celebration card. No name, label or text of his. | not reproduced |
| Equation with a box | `02tt31.pdf` p2; `02tt11.pdf` p6 | Blank lines or cells in a bank puzzle. | `8 + ☐ = 14` in a strip. | not reproduced (a standard equation) |
| The highlight before a move (issue #48) | `Parent_Workshop_K-1_Bethlehem_transcript.md` ("highlighted those three"); no screen | Described only: the tool "highlights those three" on a click, before the next click makes the 10; what the highlight looks like is not said or shown. | Square gold tiles under the group's counters, the group raised a little, held 500 ms, then the move, with no click. | not reproduced (his look is not in the material; ours is the app's own "look here" gold) |
| Celebration strip, character, scene, pads | not in the material | no counterpart | ours only | not reproduced |
| The Shift tools' screens | not seen | Described only: ten frames, highlighted counters, "click next", then a number bond, then equations (`PD_K-2_..._AM`). | as above | cannot tell from this material (would be settled by seeing the Shift lessons' screens) |

## Breakapart (checked 2026-11-11 from four screenshots)

The owner shared four screenshots: `reference/greg-tang/online-games/breakapart-*.png` (the mode list, the addition strategies with two difficulties each, and one Doubles question at two moments). No Make 10 question was seen; its screen is assumed to be the same form with other labels. Nothing was played.

| | His game, as the screenshots show it | Make-ten mover | Verdict |
| --- | --- | --- | --- |
| Follows: what the child does | A written sum (8 + 9 = box) with a bond hanging under it: two boxes labelled in words (in the Doubles screens, the second number is broken into a double and "the rest"). The child fills the boxes in order, then the total, each time by picking one of four number tiles. Strategies: Doubles, Make 10, Make 100, Partial Sums, each at two difficulties; also subtraction, multiplication and division | Counters on a ten frame and a second number beside it. The child says what goes with 8 to make 10, the group moves, then the child gives the total. Later stages: blank frame, numerals, missing part | **follows** the idea (break the second number apart to make ten, then add the rest, in that order). Ours is counters and an open number pad; his is symbols and a choice of four. Ours does not yet do the choice of four, a bond under the sum, or his other strategies; none of these is withheld to be different (teaching page: "Not built yet", and the bond's place under "agreed differences", whose originality reason is now withdrawn) |
| Follows: time and scoring | A running clock; a wrong pick or a hint adds 5 seconds; five problems a round | Untimed; no score; no penalty; no fixed round | differs for a rule elsewhere in this repo: answers are never timed |
| Name | Breakapart | Make-ten mover | not reproduced |
| Artwork and characters | A logo with a three-dot bond mark, a purple menu button, a yellow hint button | None of it | not reproduced |
| Written text | Four numbered instructions; box labels "Double" and "The rest"; "Problem 1 of 5" | None used | not reproduced |
| Look | Equation across the top, a bond of two square boxes with a caret joining them under it, a row of four large teal tiles, a hint button, a clock at the top right | A picture panel; a round bond and two written steps stand beside each other in the celebration and in help, shown to the child, not filled in; a number pad along the bottom | not reproduced |

**What this means for future work.** The rule book (R56) puts the bond under the number that is broken apart, and he plays Breakapart with the child filling boxes in order. Both are play, and play may follow his. Ours has the bond beside the steps today. The teaching page lists that among its agreed differences, and one of its reasons there is this page's earlier limit, which is now withdrawn; the owner may want to look at that difference again. Moving the bond under the number, or having the child fill it in order, would follow him and is allowed. What must stay ours is the look: a round bond in our colours and our own pad, not his square boxes with a caret, his teal tiles, his clock or his labels. Check this page again when it is built.

## Numskill (checked 2026-11-11 from three screenshots)

The owner shared three screenshots: `reference/greg-tang/online-games/numskill-*`. Nothing was played.

| | His game, as the screenshots show it | Our three games | Verdict |
| --- | --- | --- | --- |
| Follows: what the child does | Six coloured number tiles and one to three empty rows of three boxes, each called a set. The child picks three of the tiles to fill a set; in the filled sets shown, two of the numbers add to the third (2, 5, 7 and 2, 7, 9). A tile can be used in more than one set | A picture of counters or a written question with one answer on a number pad. None has the child choose number trios among tiles | **different skill**: no game of ours plays this yet. Number facts within 20 are shared, as generic content. If one is built it follows his play and gets its own page |
| Name | Numskill | Flash frame, Bond builder, Make-ten mover | not reproduced |
| Artwork and characters | None; tiles only | Ours has pictures; none like his | not reproduced |
| Written text | "Set 1", "Set 2", "Set 3" | Not used | not reproduced |
| Look | Rows of three boxes along the top, six large coloured tiles in a grid below, no picture | A picture panel over the child's world, a number pad along the bottom | not reproduced |

## On a phone held upright (checked 2026-11-15, issue #105)

Upright on a phone the wide pictures stand one piece above the other ([Interpretation 62](../app/62-wide-pictures-stacked-on-a-phone-held-upright.md); owner, 2026-11-14): make-ten and five and five's frame and place (or two frames), subtracting across 10's work, place, ten and ones in one column, and within 100 the small tens in two rows of five over the working frame, the second place under it or beside it. His NumTanga cards (`02tt11.pdf` p4) stack small frames, and draw tens as stacked ten frames; stacking pieces on a narrow page is the standard way to fit them, and is shared, as the ten frame is. Ours keeps everything that is its own: the boards, wells, counters and colours, the dashed place, the small tens as filled frames in the tens colour, the covers, the moves and the white panel, at the size of the screen, with no card, black outline or text of his. Name, artwork and written text are as above: nothing changes. **Not reproduced.**

## What this page could not check

His online games other than those above (Minus Mania, Funny Numbers and any others) are not in the material and were not checked. The Shift lessons and his place value tools are described aloud only. Subtraction methods are compared with what he demonstrates in the transcripts, not with a worksheet, because no worksheet in the material subtracts across ten. Breakapart and Numskill are known only from the screenshots above.

## Shifting a ten (issue #11 part A), checked 2026-11-12

Checked against `reference/greg-tang/` again for this skill: the five transcripts (searched for shift, regroup, 43, cross, within 50), the nine worksheet PDFs (no page on regrouping or shifting a ten) and the twelve screenshots (none of a shift lesson; rules Q24).

- **(a) What ours follows:** his two steps (43 is 40 and 3; shift a ten, 30 and 13), within 50, his order of models (blocks, the bond, the numeral), his move in the bond (cross the ten out and move it over) and his words "shift a ten". See the row "Shift within 50, Shift 10 pro" above. **follows closely**.
- **(b) Name:** no title. The child hears "Shift a ten." as a spoken verb; the grown-up's list says "Shift a ten, within 50". Neither is "Shift within 50" or "Shift 10 pro". **not reproduced**.
- **(b) Artwork:** ours draws the app's own small tens, working frame and counters, our own bond circles (bond.ts) and a pink cross-out and arrow. His shift screens are not in the material, so they cannot have been copied; his worksheets have nothing on it. **not reproduced** (cannot be compared with his screens, which were not seen).
- **(b) Written text:** nothing is written on screen but numbers, the bond and the equation. The spoken lines are our sentences around his teaching words ("Shift a ten", "cross out ... move it over", "is the same as"), which ADR 0005 allows. **not reproduced**.
- **(b) Look of the screen:** the question screen is this game's own (flat colour, the character in its corner, our pads); the bond written over in place was drawn for us as one of three options before it was built. **not reproduced**.

## Grade 2, checked 2026-12-27 (issues #154, #155, #157 to #159)

Searched `reference/greg-tang/` (text files, `.mhtml` left out).

- **(a) What ours follows:** the pair that makes ten first; tens, then ones; a ten shifted before taking away. **follows closely**.
- **(b) Spoken lines:** "Which two make 10?", "is not enough to take away" and "How many ones now?" have no hit as sentences. "Shift a ten" is his teaching phrase, already followed (allowed). **not reproduced**.
- **(b) Artwork and look:** the app's own small tens, frames, gold tile and cross-outs, drawn for these screens. **not reproduced**.
- **Not checked:** his worksheet PDFs and live tools.
