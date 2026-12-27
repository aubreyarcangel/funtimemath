# Grade 2 skill map

Status: **The six decisions (section 6) and the order of building (section 3) were agreed by the owner on 2026-11-21, who accepted our recommendations ("I'll go with all your recommendations"). The first nine skills (slices 0 to 8) were built on 2026-12-27; nothing after them is.** [ADR 0001](../adr/0001-grade-caps-and-depth-stages.md) has the amendment for a third grade, of the same date. Each skill row stays a proposal until its own ticket builds it: its id, range and stages are settled there, and a range marked judgement is ours, not the owner's. The points this page lists as open stay open. How a grade 2 child meets the earlier skills, and the other points of slice 0, were decided on 2026-11-21 on issue #129 (section 5). Written for issue #124 on 2026-11-21.

**Changed on 2026-12-27** (owner; [ADR 0013](../adr/0013-a-grown-up-sets-the-start-and-the-pace.md) and the [ADR 0001 amendment](../adr/0001-grade-caps-and-depth-stages.md) of that date). Where this page says otherwise, these hold:

- A child who starts in grade 2 has the earlier skills marked known, with no placement questions (section 5, point 1).
- Grade 2 is offered once the nine skills of slices 1 to 4 and 6 to 8 are built, not at slice 1 (section 5, point 4).
- Recall of facts to 20, untimed, comes after those nine skills (decision 4 said not for now).
- Story problems to 100 follow. Story boxes, built since this page was written, already has story problems to 20 in grade 1. We suggest it for them in place of the new bar-model game of slices 9 to 11; their tickets settle that.
- Numbers to 1,000 and the "later" row wait until the owner chooses them.

This page changes no code. Where it says what else must change (section 5), each change is made by the ticket that needs it.

## How to read this page

- **His** means Greg Tang's grade 2 teacher guide, in [reference/greg-tang/teacher-guide/grade-2/](../../reference/greg-tang/teacher-guide/grade-2/README.md). The authority is each unit's `text.md` and its pictures, then the unit's `notes.md`, then the index and [digest](../../reference/greg-tang/teacher-guide/grade-2/digest.md).
- **Citations.** "G2 U3 T85" is `grade-2/unit-03/text.md` line 85. "G2 U3 N, Methods" is the section of `grade-2/unit-03/notes.md`. "u03/image08" is `grade-2/unit-03/image08.png`. "G1 U10 T238" is the same for his grade 1 guide, `teacher-guide/grade-1/`. "R101" is a rule in [rules.md](rules.md). "SK 484" is `src/engine/skills.ts` line 484.
- **How a row was checked.** **text read**: the line was read in `text.md`. **picture opened 2026-11-21**: the picture was opened in the [picture check](../../reference/greg-tang/teacher-guide/grade-2/picture-check.md), which opened all 173 grade 2 pictures, and it shows what the row says. **inferred**: our reading, not stated or shown. An inference is never upgraded.
- **Ids are provisional.** They copy the style of `src/engine/skills.ts`. Once a skill is built its id is stored in saves and cannot be renamed (SK 3 to 6), so the owner may want to change any of them now.
- **Stages** are the four of ADR 0001: counters, blank (visualise), numerals, missing. His grade 2 names a different four: concrete (discs on frames), pictorial (bonds), abstract (equations), then mental (G2 U3 T43; G2 U7 T118; G2 U8 N, Methods; G2 U9 N, 3-Digit Subtrahends). The table says which of ours a row could have, and where his material has no picture of that stage. Which stages a built skill gets is decided on its game's teaching page, as for the six games now.
- **Today the app has 31 skills**, 17 kindergarten and 14 grade 1 (SK 24 to 55).

## 1. What his grade 2 is, in one table

| Unit | His title | Range | Game today? |
| --- | --- | --- | --- |
| 1 | Tune Up | to 100; subitize to 1,000 (G2 U1 T36) | Partly: Make-ten mover, Many ways, Flash frame, Bond builder |
| 2 | Grouping | to about 50 | No: new strand |
| 3 | Operations to 100 | to 100 | Partly: Make-ten mover; the bar graph is a new strand |
| 4 | Word problems to 100 | to 100 | No: new strand |
| 5 | Fractions | halves to eighths | No: new strand |
| 6 | Two-step word problems | to about 100 | No: new strand |
| 7 | Place value to 1,000 | to 999 | Partly: Match maker, Many ways, Make-ten mover |
| 8 | Add to 1,000 | to 1,000 | Partly: Make-ten mover; skip counting and perimeter are new |
| 9 | Subtract to 1,000 | to 1,000 | Partly: Make-ten mover; skip counting back is new |
| 10 | Measurement | lengths, money to $1, clock to 5 minutes | No: new strand |
| 11 | Data | counts to 20 | No: new strand |
| 12 | Geometry | small counts | No: new strand |

Sources: the index, section 1, and each unit's notes. He says grade 2 starts at 20 and soon reaches 1,000 (G2 U1 T7). Units 8 and 9 are the last units on number and calculation in grade 2 (G2 U8 T7; G2 U9 T20). Unit 2 is a break from calculation (G2 U2 T7).

**Steady scale has no grade 2.** His grade 2 guide has no scale or seesaw picture, and his puzzle catalogue lists his balance puzzle in kindergarten and grade 1 only ("None in G2", `teacher-guide/puzzles.md` line 580; "Open: why G2 drops it", line 279). The nearest grade 2 work is judging written equations true (G2 U8 N and G2 U9 N, Brain Builders) and equations with two operations (G2 U2 N). A grade 2 Steady scale would be our own (decision 5).

## 2. The map (each row a proposal until its ticket)

Two groups.

- **Group A** continues a game the app has. Each row is worked out.
- **Group B** is a new strand. Each is a short list of candidate skills. **None can be built before it has a game design, an [originality record](../originality/README.md) and a teaching page** (AGENTS.md; [adding-a-game.md](../agents/adding-a-game.md)).

### Group A: skills that continue a game the app has

His unit order. "Prereq." names existing ids (in `src/engine/skills.ts`) or ids proposed here.

**Every entry in the Game column is our judgement.** His guide has no games of ours; we chose the game whose picture and method come nearest. The Checked column covers the example, the range and the source, never the choice of game.

#### Unit 1: Tune Up (to 100)

His unit 1 is a tune-up of grade 1 methods (G2 U1 N, What the unit teaches). Several of its methods are already skills; they are listed so nothing is built twice.

| Working id | What the child does (his example) | Game | Range | Stages | Prereq. | Source | Checked |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `g2-forms-two-digit` | Match a two-digit number shown as tens and ones to its expanded form and its tens-and-ones name: 25 is 20 and 5, "2 ten 5" | Many ways | 21 to 99 | counters (as Many ways' three; his discs, sticks and bonds are all pictured, so other stages are possible) | `k-forms-teens`, `k-see-21-to-50` | G2 U1 T30, T32; G2 U1 N, Methods; u01/image08, image04, image10; R166 (his grade 1 says it too) | text read; picture opened 2026-11-21 |
| `g2-shift-a-ten-to-100` | Shift a ten within 100: 43 is 40 and 3, and also 30 and 13 | Make-ten mover | 51 to 99, never a multiple of ten (`g1-shift-a-ten` has 21 to 49) | counters (discs), blank (his grade 1 "visualize the discs and the shift", G1 U9 T108), numerals (bond); missing: no picture | `g1-shift-a-ten`, `k-see-51-to-100` | G2 U1 T40; G2 U3 T87 (43 as 3 tens 13 ones, then 2 tens 23, and on); his grade 1 shifts 92 (G1 U9 T99 to T104) | text read. No unit 1 picture shows a shift: u01/image10 shows 25 as 20 and 5 only (picture opened 2026-11-21) |
| `g2-three-addends` | Add three numbers by finding two that make ten first: 3 + 4 + 7 is 3 + 7 = 10, then 10 + 4 | Make-ten mover | three single digits, two of them a pair to 10, total 11 to 19 (judgement: his example) | counters, numerals; blank and missing: no picture | `g1-add-across-10` | G2 U1 T67; R102 (three addends within 20 are grade 1 in his workshops) | text read; no picture of it in grade 2 |
| `g2-add-tens` | Add tens as units: 2 tens and 6 tens make 8 tens, 20 + 60 = 80 | Bond builder (judgement: a join with tens as the unit) | two multiples of ten, total at most 100 | counters (discs or sticks), numerals, missing | `k-join-to-10`, `k-see-51-to-100` | Assumed by G2 U1 T10; taught in his grade 1, G1 U10 T121 to T123 | text read; no grade 2 picture |
| `g2-subtract-tens` | Take tens from tens: 7 tens − 5 tens = 2 tens, 70 − 50 = 20 (his grade 1 example, G1 U10 T254; his grade 2 prints no example of it) | Bond builder (judgement) | multiples of ten, start at most 100 | counters, numerals, missing | `g2-add-tens` | G2 U1 T98; G2 U3 T81 to T83; his grade 1, G1 U10 T238 to T246 | text read; no grade 2 picture |
| `g2-see-to-1000` | See a number to 1,000 on frames as hundreds, tens and ones, and say how many more make the next ten | Flash frame | 101 to 999 (judgement: never a multiple of ten, as `k-see-51-to-100`) | counters (flashed) only; no picture of a flash in his grade 2 | `k-see-51-to-100`, `g2-forms-three-digit` | G2 U1 T36 ("even up to 1,000"); u01/image04 is one still 25, not a flash (picture opened 2026-11-21); three frames per number, u07/image26 | text read; picture opened 2026-11-21 for the frames. Placed with unit 7 in the order of building, since three-digit numbers are built there |

**Already skills, nothing new:** making ten in a teen sum and across the next ten (36 + 8, u01/image01; `g1-add-across-10`, `g1-add-across-next-ten`); taking to ten (15 − 6, u01/image05; `g1-subtract-across-10`). Both pictures opened 2026-11-21. **Unit 1 word problems to 20** (u01/image13, image14, image11) are in Group B, the bar-model strand.

#### Unit 3: Operations to 100

| Working id | What the child does (his example) | Game | Range | Stages | Prereq. | Source | Checked |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `g2-add-two-digit` | Add two two-digit numbers by tens and ones: 72 + 23 is 70 + 20 = 90, 2 + 3 = 5, 90 + 5 = 95 | Make-ten mover (judgement: its tens-and-ones picture; whether this method belongs in that game is a design question) | two two-digit numbers, ones total at most 9, total at most 99 | counters (discs on frames), numerals (bonds and equations); blank and missing: no picture | `g2-add-tens`, `g2-forms-two-digit` | G2 U3 T31, T33; u03/image07; u03/image01 (his tool's screen) | text read; picture opened 2026-11-21 |
| `g2-add-two-digit-regroup` | The same when the ones make ten or more: 38 + 35 is 60, 13, then 73 | Make-ten mover | ones total 10 to 18, total at most 100 | counters, numerals | `g2-add-two-digit`, `g1-add-across-10` | G2 U3 T37; u03/image05 | text read; picture opened 2026-11-21 |
| `g2-add-three-two-digit` | Three two-digit numbers, tens then ones: 18 + 14 + 18 is 30, 20, then 50 | Make-ten mover | three two-digit numbers, total at most 100 | counters, numerals | `g2-add-two-digit-regroup` | G2 U3 T41; u03/image11 | text read; picture opened 2026-11-21 |
| `g2-subtract-two-digit` | Take a two-digit number, shifting a ten when the ones are too few: 45 − 16, 45 is 30 and 15, 30 − 10 = 20, 15 − 6 = 9, 20 + 9 = 29 | Make-ten mover | start 21 to 99, take 11 to 89 with fewer ones than the start needs (judgement on the bounds) | numerals (expanded form and bonds); counters: no grade 2 picture of it on discs within 100 | `g2-subtract-tens`, `g2-shift-a-ten-to-100` | G2 U3 T81 to T87; also G2 U6 (32 − 14, 56 − 19: u06/image08, image06) | text read; the unit 6 pictures opened 2026-11-21. Whether a no-shift case (47 − 23) comes first is not in his unit 3 text; his unit 9 does put "no regrouping" first (G2 U9 N, 2-Digit Subtrahends): inferred |

**Already a skill:** taking a single digit to a multiple of ten (26 − 9, 98 − 9; u03/image08, image09, opened 2026-11-21) is `g1-subtract-within-100` (SK 409 to 422). **The bar graph** in unit 3 (u03/image02) is in Group B, graphs.

His grade 2 lines tens under tens when the equations are written vertically (G2 U3 T33), while R149 says to write horizontally in these games, with vertical work in later grades (from his grade 1). Settled 2026-12-27: written across ([make-ten-mover.md](make-ten-mover.md), "Grade 2").

#### Unit 7: Place value to 1,000

| Working id | What the child does (his example) | Game | Range | Stages | Prereq. | Source | Checked |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `g2-compare-to-100` | Compare two two-digit numbers, write `<` or `>`, then say how many more: 82 < 84, the difference is 2 | Match maker | 21 to 99. His order of cases: same tens, then same ones ("How much is 4 tens?"), then more tens and more ones, then one with more tens and the other more ones (a ten shifted) | counters (discs), numerals (bonds), then "in the mind" (G2 U7 T33, T34); Match maker is counters only today | `g1-compare-to-20`, `k-see-51-to-100`. The signs are taught here, as his unit 7 reviews them (section 4) | G2 U7 T22 to T34; u07/image15 (3 < 5), image23 (82 < 84), image20 (33 as 20 and 13) | text read; picture opened 2026-11-21 |
| `g2-forms-three-digit` | Match a three-digit number on hundreds, tens and ones frames to its expanded form and name: 913 is 900 + 10 + 3, "9 hundred, 1 ten, 3" | Many ways | 100 to 999 | counters | `g2-forms-two-digit` | G2 U7 T59 to T68; u07/image26, image08 | text read; picture opened 2026-11-21 (image08's wording corrected that day) |
| `g2-compare-to-1000` | Compare three-digit numbers: hundreds, then tens, then ones: 424 < 425 | Match maker | 100 to 999 | counters (discs), numerals | `g2-compare-to-100`, `g2-forms-three-digit` | G2 U7 T70; u07/image01 | text read; picture opened 2026-11-21 |
| `g2-shift-a-ten-three-digit` | Shift a ten in a three-digit number: 758 is 700 + 50 + 8, and also 700 + 40 + 18 | Make-ten mover | 110 to 999, tens not 0, ones not 0 (judgement) | counters (discs), numerals (bond), then the final bond only, in the mind (G2 U7 T118) | `g2-shift-a-ten-to-100`, `g2-forms-three-digit` | G2 U7 T102 to T107; u07/image21 | text read; picture opened 2026-11-21 |
| `g2-shift-a-hundred` | Shift a hundred: 432 is 400 + 30 + 2, and also 300 + 130 + 2 | Make-ten mover | 200 to 999, not a multiple of 100 (judgement: his examples keep a hundred) | counters, numerals | `g2-shift-a-ten-three-digit` | G2 U7 T110 to T117; u07/image07 | text read; picture opened 2026-11-21 |
| `g2-shift-both` | Shift a hundred, then a ten: 598 is 400 + 190 + 8, then 400 + 180 + 18; later in one step | Make-ten mover | 200 to 999, tens and ones not 0 (judgement) | counters, numerals | `g2-shift-a-hundred` | G2 U7 T124, T134; u07/image13 (discs), image10 (444, bonds only) | text read; picture opened 2026-11-21 |

Three-digit numbers need a new picture: his are three separate frames side by side, hundreds, tens, ones, with discs labelled 100, 10 and 1 (u07/image26, u08/image23; picture opened 2026-11-21). The app's frames stop at 100 (`frames-to-100`, SK 22). His frames do not fill in one order (picture check, "Main things the notes leave out"), so the fill order would be ours.

#### Unit 8: Add to 1,000

| Working id | What the child does (his example) | Game | Range | Stages | Prereq. | Source | Checked |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `g2-add-to-next-hundred` | Add tens past 100 by making 100 first: 40 + 80 is 40 + 60 = 100, then 100 + 20 = 120 | Make-ten mover (it makes the next ten today; this makes the next hundred) | two multiples of ten, 10 to 90 each, total 110 to 180 | counters (discs), numerals (bond and equations), then mental | `g2-add-tens`, `g1-add-across-next-ten` | G2 U8 T34 to T36; u08/image05, image08 | text read; picture opened 2026-11-21 |
| `g2-add-across-next-hundred` | Make the next hundred: 670 + 70 is 670 + 30 = 700, then 700 + 40 = 740 | Make-ten mover | a multiple of ten 110 to 990 (not of 100), plus 20 to 90 tens, crossing the next hundred, total at most 1,000 | counters, numerals | `g2-add-to-next-hundred`, `g2-forms-three-digit` | G2 U8 T42 to T45; u08/image28 | text read; picture opened 2026-11-21 |
| `g2-add-two-digit-past-100` | Add two two-digit numbers with a total past 100: 93 + 24 is 110 + 7 = 117; 86 + 58 is 130 + 14 = 144 | Make-ten mover | two two-digit numbers, total 101 to 198 | counters (discs), numerals | `g2-add-two-digit-regroup`, `g2-add-to-next-hundred` | G2 U8 T87 to T98; u08/image20, image21 | text read; picture opened 2026-11-21 |
| `g2-add-several-two-digit` | Three or four two-digit numbers, tens then ones, looking for tens and hundreds to make: 21 + 39 + 35 = 95; 34 + 87 + 93 + 12 = 226 | Make-ten mover | three or four two-digit numbers, total at most 400 (judgement: his largest is 226) | numerals | `g2-add-two-digit-past-100` | G2 U8 N, Methods; u08/image04, image22 | text read; picture opened 2026-11-21 |
| `g2-add-subtract-hundreds` | Add and take hundreds as units: 2 hundreds + 5 hundreds = 7 hundreds (his words, inside 284 + 500); 700 − 200 = 500 is our example | Bond builder (as `g2-add-tens`) | multiples of 100, total and start at most 1,000 | counters (discs), numerals, missing | `g2-add-tens`, `g2-subtract-tens`, `g2-forms-three-digit` | Assumed by G2 U8 T14 and G2 U9 T15; said inside 284 + 500, G2 U8 T168 to T170. He gives it no lesson of its own, and his grade 1 guide has none | text read; no picture of it alone |
| `g2-add-hundreds` | Add a multiple of 100 to a three-digit number, place by place: 341 + 500 = 841 | Make-ten mover (judgement) | a three-digit number plus a multiple of 100, total at most 999 | counters (discs), numerals | `g2-forms-three-digit` | G2 U8 T169, T170; u08/image23 | text read; picture opened 2026-11-21 |
| `g2-add-three-digit` | Add two three-digit numbers with no regrouping: 654 + 144 is 700, 90, 8, then 798 | Make-ten mover | totals at most 999, each place's total at most 9 | counters, numerals | `g2-add-hundreds` | G2 U8 T174; u08/image18 | text read; picture opened 2026-11-21 |
| `g2-add-three-digit-shift` | The same with regrouping, in his order: the ones make ten (172 + 619 = 791), the tens make a hundred (684 + 185 = 869), both (195 + 458 = 653) | Make-ten mover | totals at most 999 | counters, numerals | `g2-add-three-digit`, `g2-shift-both` | G2 U8 T178 to T186; u08/image02, image07, image10 | text read; picture opened 2026-11-21 |

Skip counting and perimeter (unit 8) are in Group B.

#### Unit 9: Subtract to 1,000

| Working id | What the child does (his example) | Game | Range | Stages | Prereq. | Source | Checked |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `g2-subtract-to-hundred` | Take tens past 100 by reaching 100 first: 130 − 70 is 130 − 30 = 100, then 100 − 40 = 60 | Make-ten mover (it takes to the ten today; this takes to the hundred) | start 110 to 190, a multiple of ten; take 20 to 90 tens, more than the start's tens past 100 | counters (discs), numerals (bond), equations only | `g2-subtract-tens`, `g1-subtract-within-100`, `g2-add-to-next-hundred` | G2 U9 T35, T37; u09/image29, image02, image23 | text read; picture opened 2026-11-21 |
| `g2-subtract-across-hundred` | The same at any hundred: 420 − 30 is 420 − 20 = 400, then 400 − 10 = 390 | Make-ten mover | start a multiple of ten 210 to 990 (not of 100); take tens crossing the hundred below | numerals | `g2-subtract-to-hundred` | G2 U9 T45; u09/image08 | text read; picture opened 2026-11-21 |
| `g2-subtract-from-three-digit` | Take a two-digit number from a three-digit number, place by place, then add the parts left: 279 − 58 = 221. First ask of each place, is it easy? | Make-ten mover | start 100 to 999; no shift needed | counters (discs), numerals | `g2-forms-three-digit`, `g2-subtract-two-digit` | G2 U9 T96 to T98; u09/image16 | text read; picture opened 2026-11-21 |
| `g2-subtract-from-three-digit-shift` | The same with a shift, in his order: a ten (274 − 45, text only), a hundred (322 − 51 = 271), both (654 − 78 = 576) | Make-ten mover | start 100 to 999 | counters, numerals | `g2-subtract-from-three-digit`, `g2-shift-both` | G2 U9 T98 to T111; u09/image03, image25 | text read; picture opened 2026-11-21 |
| `g2-subtract-three-digit` | Take a three-digit number: 379 − 114 = 265 (no shift), 756 − 137 = 619 (a ten), 872 − 198 = 674 (both) | Make-ten mover | both numbers 100 to 999 | counters, numerals | `g2-subtract-from-three-digit-shift` | G2 U9 T141 onwards; u09/image10, image17, image20 | text read; picture opened 2026-11-21 |
| `g2-subtract-across-zeros` | His special cases: 300 − 113 (300 as 200, 90 and 10); 818 − 119 (a second shift needed); 906 − 209 (shift a hundred to get tens, then a ten) | Make-ten mover | both numbers 100 to 999 | numerals | `g2-subtract-three-digit` | G2 U9 T195 to T203; u09/image24, image01, image22 | text read; picture opened 2026-11-21 |

Skip counting back (unit 9) is in Group B.

**Bond builder in grade 2.** The ticket expected three-part bonds (hundreds, tens and ones) in Bond builder. In his grade 2 those bonds are always the expanded form of one number (u07/image10, u08/image18, u09/image13; picture opened 2026-11-21), which is the Many ways and Make-ten mover rows above. We found no grade 2 work that continues Bond builder's split of a total into two parts except tens as units (`g2-add-tens`, `g2-subtract-tens`), and that placement is our judgement.

**Group A count: 30 skills** (6 in unit 1, 4 in unit 3, 6 in unit 7, 8 in unit 8, 6 in unit 9).

### Group B: new strands

Each needs a game design, an originality record and a teaching page before any skill in it is built. The candidates are listed with less detail; ranges are his. Pictures named were opened on 2026-11-21.

**Not new to a grade 1 child in his guide.** New to the app, but his grade 1 already teaches the start of most of these strands (his grade 1 index, section 2, unit rows): word problems to 20 with part-total boxes and bars (G1 U6); even and odd by pairing (G1 U3, also G1 U3 T36 to T40); equal groups and arrays (G1 U4); picture graphs (G1 U2, U3); halves, thirds and fourths (G1 U7); length in paper clips, up to 4 coins, and the clock to the hour and half hour (G1 U11); naming, drawing and comparing flat shapes (G1 U12). His grade 2 builds on each: eighths, rulers, coins to $1, the clock to 5 minutes, bar graphs and line plots. Skip counting by 5, 10 and 100, order of operations and perimeter we did not find in his grade 1 index; his grade 1 does touch skip counting once, by tens on fingers and by twos with hands, in a Problem of the Day (G1 U10 T276), which the index does not list.

#### Word problems with bar models (units 1, 4, 6)

Until 2026-11-21 [design.md](../design.md)'s "Later" list named this the next strand ("word problems with bar models (the 15 additive problem types)"); its grade 2 bullet now keeps that, pointing here. His routine: read all, go sentence by sentence, mark each number part or total, fill the diagram, write the equations (a subtraction and an addition), fill the sentence (G2 U1 T102 to T110; G2 U4 N, Methods). His unknowns go result, then change, then start; and difference, then larger and smaller (G2 U4 N; R103). Do not tell the child in advance which bar is given (G2 U4 N, Words).

| Working id | What, his example | Range | Source |
| --- | --- | --- | --- |
| `g2-story-part-total-to-20` | Part-part-total, total unknown: 7 lawns and 6 lawns | to 20 | G2 U1 T100 to T112; u01/image13 |
| `g2-story-compare-to-20` | How many more, on two bars with a dotted difference bar: 16 and 7 | to 20 | G2 U1 T114 to T116; u01/image14, image11 |
| `g2-story-total-unknown` | Part-total, result unknown | to 100 | G2 U4 T25; G2 U4 N |
| `g2-story-change-unknown` | 35 + ? = 57 | to 100 | G2 U4 T25 to T53; u04/image06, image03 |
| `g2-story-start-unknown` | 39 + ? = 75 (written that way round) | to 100 | G2 U4 N; u04/image07, image02 |
| `g2-story-compare-difference` | Cara 45, Joy 29 | to 100 | G2 U4 T69; u04/image09 |
| `g2-story-compare-larger-smaller` | Ruth 39, Jill 18 more | to 100 | G2 U4 T88 to T100; u04/image05 |
| `g2-story-two-step-join` | 22 + 27 = 49, then 49 + 17 | to about 100 | G2 U6 T19; u06/image10, image04 |
| `g2-story-two-step-difference` | Total 75, Leo 26, then how many more | to about 100 | G2 U6 N; u06/image14, image15 |
| `g2-story-two-step-compare` | 11 fewer, then the total; "22 fewer than Clark" | to about 100 | G2 U6 N; u06/image12, image09, image08, image06 |

Most printed unit 4 and unit 6 problems need regrouping, though his tool screens show "No Regroup" (picture check). So these skills come after the regrouping skills of Group A, unit 3.

#### Grouping: even and odd, equal groups, arrays, patterns, order of operations (unit 2)

| Working id | What, his example | Source |
| --- | --- | --- |
| `g2-even-odd` | Pair counters; one left without a partner means odd: 19 apples | G2 U2 T14 to T26; u02/image02 |
| `g2-even-odd-sums` | Even + even, odd + odd, odd + even, by pairing | G2 U2 T22 to T26 |
| `g2-equal-groups` | 5 groups of 2: how many groups, in each, in all | G2 U2 T30 to T32; u02/image12 |
| `g2-arrays` | 5 rows and 4 columns; a rectangle cut into same-size squares | G2 U2 T54 to T62; u02/image05, image11; also G2 U12 (3 by 3), u12/image03 |
| `g2-pattern-rule` | Rule add 7: 0, 7, 14, ...; the 8th number | G2 U2 N; u02/image06, image04 |
| `g2-order-of-operations` | Left to right; brackets first: 4 + (7 − 6) = 5 | G2 U2 T94; u02/image01 |

[design.md §2](../design.md) keeps equal groups as a way of seeing, with no multiplication notation (line 54). His unit 2 notes record one "5x4=20" (G2 U2 N). Which holds is for the strand's teaching page.

#### Skip counting and perimeter (units 8, 9)

| Working id | What, his example | Source |
| --- | --- | --- |
| `g2-skip-count` | Fill the missing numbers counting by 5, 10, 100: 485, 490, ... | G2 U8 T25 to T30; u08/image17, image15, image11 |
| `g2-skip-count-back` | The same backwards | G2 U9 T26 to T31 |
| `g2-perimeter` | Add the sides: a square of 38 m is 152 m | G2 U8 T115; u08/image29 ("m" as metres is inferred) |

#### Fractions (unit 5)

| Working id | What | Source |
| --- | --- | --- |
| `g2-equal-parts` | Halves, thirds, fourths, eighths of a bar, then a square and a circle | G2 U5 T20, T77; u05/image23, image05 |
| `g2-name-fractions` | Unit then proper fractions: 5 eighths shaded | G2 U5 N; u05/image06, image24, image18 |
| `g2-equal-not-same-shape` | Equal parts need not be the same shape | G2 U5 N; u05/image11, image17 |

The design does not list fractions ([design.md §1](../design.md)).

#### Measurement, money, time (unit 10)

| Working id | What | Source |
| --- | --- | --- |
| `g2-length-units` | Length in paper clips, no gaps, no overlaps; bigger unit, fewer needed | G2 U10 T21; u10/image26, image16, image39 |
| `g2-ruler-length` | Length on a ruler from any start: end minus start | G2 U10 T56; u10/image27, image36 (image27's key prints a wrong equation, "3-2=2": picture check) |
| `g2-number-line-bars` | Add and take on a number line with bars, making tens: 12 + 9, 23 − 4 | G2 U10 T131; u10/image14, image30, image12 |
| `g2-coins` | Coin values, totals to $1, compare: 40¢ < 51¢ | G2 U10 T180; u10/image23, image19, image09 |
| `g2-clock` | The clock to 5 minutes, a.m. and p.m. | G2 U10 T231; u10/image20, image01, image21, image32 |

#### Graphs (units 3, 11)

| Working id | What | Source |
| --- | --- | --- |
| `g2-read-graph` | Picture and bar graphs: most, fewest, how many more; counts to 20 | G2 U3 T53 to T63; G2 U11 T19; u03/image02, u11/image04, image03, image12 |
| `g2-line-plot` | Plot and read a line plot | G2 U11 T76; u11/image08, image01, image05 |

#### Geometry (unit 12)

| Working id | What | Source |
| --- | --- | --- |
| `g2-shape-attributes` | Sides and square corners; what defines a shape and what only describes it | G2 U12 T19; u12/image04, image06, image08 |
| `g2-partition-rectangle` | Rows and columns of unit squares | G2 U12 N; u12/image03 |

**Group B count: 31 candidate skills** (10 word problems, 6 grouping, 3 skip counting and perimeter, 3 fractions, 5 measurement, money and time, 2 graphs, 2 geometry). Units 2, 11 and 12 are thin in his material (section 8), so their candidates are the least certain.

## 3. A suggested order of building

His unit order, with the existing games first (decision 2). Each slice is meant to be one ticket. The running count is the number of skills in the app after the slice; today it is 31.

| Slice | What | New skills | Count after |
| --- | --- | --- | --- |
| 0 | The grade itself, in the engine, with grade 2 not yet offered on the Grade button ([issue #129](https://github.com/aubreyarcangel/funtimemath/issues/129); its four points decided 2026-11-21, section 5). The ADR 0001 amendment it needs was agreed on 2026-11-21 (section 5) | none | 31 |
| 1 | Two-digit numbers as tens and ones, and their names (unit 1) | `g2-forms-two-digit` | 32 |
| 2 | Shifting a ten within 100 (unit 1) | `g2-shift-a-ten-to-100` | 33 |
| 3 | Three addends (unit 1) | `g2-three-addends` | 34 |
| 4 | Adding and taking tens (unit 1) | `g2-add-tens`, `g2-subtract-tens` | 36 |
| **5** | **Rewrite the mastery-creature sentence in app.md and its test, keeping 12 creatures (decision 6, decided). No skill can be added after slice 4 until this is done** | none | 36 |
| 6 | Adding two-digit numbers (unit 3) | `g2-add-two-digit`, `g2-add-two-digit-regroup` | **38: the 37th skill is `g2-add-two-digit`** |
| 7 | Three two-digit addends (unit 3) | `g2-add-three-two-digit` | 39 |
| 8 | Taking a two-digit number within 100 (unit 3) | `g2-subtract-two-digit` | 40 |
| 9 | The bar-model game: design page, originality record, teaching page; then unit 1's word problems to 20 | `g2-story-part-total-to-20`, `g2-story-compare-to-20` | 42 |
| 10 | Unit 4 word problems to 100 | the five unit 4 rows of Group B | 47 |
| 11 | Unit 6 two-step problems | the three unit 6 rows | 50 |
| 12 | Unit 7: comparing with `<` and `>`, three-digit forms, three-digit compare (each may be its own ticket) | `g2-compare-to-100`, `g2-forms-three-digit`, `g2-compare-to-1000` | 53 |
| 13 | Unit 7: shifting in three-digit numbers, and seeing to 1,000 | `g2-shift-a-ten-three-digit`, `g2-shift-a-hundred`, `g2-shift-both`, `g2-see-to-1000` | 57 |
| 14 | Unit 8 (several tickets) | the eight unit 8 rows | 65 |
| 15 | Unit 9 (several tickets) | the six unit 9 rows | 71 |
| later | Units 2, 5, 10, 11, 12 and skip counting: each a new game, if the owner wants it | up to 21 | up to 92 |

Plainly: **the 37th skill comes in slice 6, with the first unit 3 skill.** Before it, the sentence in [app.md](../app.md) and its test in `src/theme/themes.test.ts` are rewritten, keeping 12 mastery creatures (decision 6, decided 2026-11-21). Today the test pins `SKILLS.length` to 31 (line 94) and its sentence can say at most 36 skills (its third-round branch, line 38; its number words stop at "fifteen", line 23; [adding-a-game.md](../agents/adding-a-game.md), "How far that sentence goes"). If the owner adds grade 1 skills first (section 4, option B), the 37th comes that many skills sooner.

This order leaves out unit 2, which his order puts before unit 3. His unit 2 is "a break from the computational work" (G2 U2 T7), and it needs a new game; so does unit 5. Putting the bar-model game first among the new games follows design.md, whose "Later" list named it the next strand until 2026-11-21 and still does, now through this page. Both are our judgement (decision 2).

## 4. What "grade 1 complete" should mean

### What it is today

- **The code.** The adult summary's `gradeComplete` is true when every skill of the profile's grade is solid, and a skill is solid when every one of its stages is mastered (`src/engine/summary.ts` lines 81 and 95; [engine.md](../engine.md), "Adult summary"). For a grade 1 profile the grade's skills are all 31, the 17 kindergarten skills placed included (`skillsForGrade`, SK 483 to 486).
- **What it does.** The grown-up progress screen shows a banner, "Grade 1 complete: Sparkle knows every skill.", with the line that grade 1 is the top grade in the app (`progressView` in `src/app/progress.ts`).
- **What it does not do.** The Grade button does not read it. The grade panel moves a grade 1 child back to kindergarten and a kindergarten child up to grade 1, whatever the summary says (`src/app/grown-up.ts` lines 191 and 192). Promotion is an adult action (ADR 0001).

### The gap

Grade 1 complete today covers grade 1 up to the caps in [design.md §2](../design.md): within 20, the next ten and adding or taking a single digit across a ten within 100, and shifting a ten within 50. His grade 2 starts by assuming more:

| What his grade 2 assumes | Where it assumes it | His grade 1 guide | His grade 2 re-teaches it | In the app |
| --- | --- | --- | --- | --- |
| Adding and taking multiples of 10 | G2 U1 T10; G2 U8 T13; G2 U9 T14 | Yes: G1 U10 T121 to T123 (add), T238 to T246 (take) | Yes, in unit 1 (G2 U1 T98) and unit 3 (G2 U3 T81) | No |
| Shifting a ten past 49 | G2 U1 T11 ("familiar with shifting 10") | Yes: 92 as 80 and 12, G1 U9 T99 to T104 | Yes, in unit 1 (G2 U1 T40) and unit 3 (T87) | Within 50 only (`g1-shift-a-ten`) |
| The signs `<` and `>` | G2 U7 T10 (a prerequisite of unit 7) | Yes: the dot method, G1 U2 T19, T92 to T95 | Yes, as review, in unit 7 (G2 U7 T22) | No: Match maker says "more" and "fewer", no symbol |
| Adding and taking multiples of 100 | G2 U8 T14; G2 U9 T15 | No: not found in his grade 1 guide | Only inside 284 + 500 ("2 hundreds + 5 hundreds", G2 U8 T168 to T170); no lesson of its own | No |
| Even and odd | Used in unit 7 clues; "review Lesson 16" (G2 U7 T151) | Yes: pairing, G1 U3 T36 to T40 | Yes: unit 2 (G2 U2 T14 to T26) | No |
| Adding two two-digit numbers | Not listed as assumed | Yes: G1 U10 T202 to T216 | Yes, unit 3 (G2 U3 T31 to T41) | No |
| Word problems to 20 with part-total and bar diagrams | G2 U1 T12, T13 | Yes: G1 U6 (index) | Yes, unit 1 (G2 U1 T100 to T116) | No |
| Three addends within 20 | Not listed as assumed | Yes: G1 U4 (index); R102 | Yes, unit 1 (G2 U1 T67) | No |
| Facts to 10 automatic, to 20 fluent | G2 U8 T9, T10; G2 U9 T9, T10. By the end of grade 1, facts to 10 fluent (G2 U1 T7) | — | Fact practice for those who need it (G2 U1 T22) | Within 10 has a speed stage (`g1-pairs-to-10`); 11 to 20 is strategy stage only (design.md line 52) |

**Where this table departs from the ticket.** It adds multiples of 100 (assumed by G2 U8 T14 and G2 U9 T15, in no lesson of his grade 1 guide), adding two two-digit numbers, word problems to 20, three addends, and facts to 20; and it corrects one item. The ticket lists "subtracting a two-digit number" as assumed. His grade 2 does not list it among unit 1's prerequisites (G2 U1 T9 to T14), and his grade 1 guide teaches only taking multiples of ten within 100 (G1 U10 T238). It is first taught in his grade 2, unit 3 (G2 U3 T85, 45 − 16). So it is grade 2 work, not a gap.

### Options

- **A. Keep it as it is.** Grade 1 complete stays "the 31 skills solid". The gap items are met in grade 2, mostly as his unit 1 and unit 3 re-teach them. Nothing is added to grade 1.
- **B. Add every gap item his grade 1 teaches as a grade 1 skill.** Grade 1 complete then covers what his grade 2 assumes. Several items need a game the app does not have (even and odd, word problems), so grade 1 complete would wait on new games.
- **C. Place each gap item where his grade 2 re-teaches it.** Every gap item in the table is re-taught somewhere in his grade 2, so each becomes a grade 2 skill at that point, and grade 1 gains no skill: multiples of ten, shifting a ten within 100 and three addends are the first grade 2 skills (slices 1 to 4); word problems to 20 are the first skills of the bar-model game (slice 9); the signs `<` and `>` come with `g2-compare-to-100`, since his unit 7 reviews them (G2 U7 T22 to T27; slice 12); even and odd go with his unit 2 strand (G2 U2 T14 to T26); multiples of 100 come with unit 8 (`g2-add-subtract-hundreds`, slice 14). Promotion stays an adult action, and the Grade button stays free of the summary.

What option C means for Sparkle in practice: grade 1 complete stays what it is now, her 31 skills solid; nothing new has to be built for grade 1 before she can move up. Her grown-up can move her up at any time with the Grade button; the banner is advice, not a gate. Her first grade 2 work would be his unit 1 tune-up (slices 1 to 4), which re-teaches what his grade 2 assumes at its start. The gap items she has not met come in grade 2 where he re-teaches them, the signs `<` and `>` not until unit 7.

## 5. The amendment to ADR 0001

It is dated 2026-11-21. Its third grade rests on the owner's wish recorded on issue #124 (2026-11-20: Sparkle able to move up to grade 2 work once grade 1 is complete); the rest on the owner's acceptance of section 6 on 2026-11-21. It is in [ADR 0001](../adr/0001-grade-caps-and-depth-stages.md#amendment-2026-11-21-a-third-grade-grade-2-issue-124), and that file is the record; the draft it was made from is kept below for the history. The ADR differs from the draft in three places, all from the decisions: within 100 is agreed and within 1,000 is not yet (decision 1); there is no speed stage within 20 for now (decision 4); and placement is decided (slice 0, issue #129, below).

<details><summary>The draft, as proposed</summary>

> ### Amendment, (date agreed): a third grade, grade 2 (issue #124)
>
> Owner decision, (date): the app gains a third grade, `'2'`, above kindergarten and grade 1, so a child can move up from grade 1. This amendment adds a grade, not only a range: the earlier amendments widened the cap of a grade that already existed.
>
> Under the 2026-11-11 amendment, the grade 2 cap follows his placement: his grade 2 adds and subtracts within 1,000 by the end of the year (his grade 2 guide, units 1, 7, 8 and 9). The cap does not widen to 1,000 at once. It widens **only skill by skill, as each grade 2 skill is built**, and each skill's own amendment line, design.md §2 and the glossary name its exact questions: which numbers, which operation, and which numbers are never asked (as the two amendments of 2026-11-12 do for subtracting within 100 and shifting a ten). Unlike those two, this amendment names no exact questions itself, because no grade 2 skill is built with it; each skill's own amendment line will. Within 100 comes first (his units 1, 3, 4 and 6); within 1,000 only when those skills are reached (units 7 to 9). A grade 2 skill that has not been built asks nothing.
>
> What does not widen: kindergarten and grade 1 are unchanged, and no grade 2 range reaches a kindergarten or grade 1 profile. How a grade 2 child meets the grade 1 and kindergarten skills (placement, as a grade 1 child meets the kindergarten skills, or otherwise) is (open: to be decided with slice 0). The four stages stand, and the speed stage applies only within 5 (kindergarten) and within 10 (grade 1); any speed stage for grade 2 needs its own change to this decision first (decision 4). Answers stay untimed (ADR 0010). Promotion, to grade 2 as to grade 1, stays an adult action, never automatic.

</details>

### What else must change

Done on 2026-11-21: the ADR 0001 amendment; design.md's "Later" now points to this page and its order.

**Slice 0, decided 2026-11-21** ([issue #129](https://github.com/aubreyarcangel/funtimemath/issues/129)): the owner accepted the orchestrator's four recommendations ("Okay I agree with your recommendations"); the reasons are ours, which the owner agreed to.

1. **Placement.** A grade 2 child meets every earlier skill it has not played, grade 1 and kindergarten, as placement, by the mechanism a grade 1 child meets kindergarten skills by today, unchanged. A skill with a record keeps it. The number of placement questions stays as today (`DEFAULTS.placementLength`, 4 at this writing).
2. **The banner.** A grade 2 profile shows no grade complete banner until the whole grade 2 map is built; the grade 1 banner is unchanged.
3. **Skipping a grade.** The grade panel offers all three grades, so a grade may be skipped, with the 2-second held confirm.
4. **Hidden until slice 1.** The engine gains the grade in slice 0, but the Grade button does not offer grade 2 until the first grade 2 skills exist (slice 1).
 Nothing else below is done: each item waits for the ticket that builds it (slice 0 for the grade itself).

- [design.md §2](../design.md) (Grade caps, line 41 onwards): a grade 2 entry; then a grade 2 skill map beside the two there (from section 2 of this page, as agreed).
- Not needed now (decision 4: no speed stage within 20 for now). If that changes later: first ADR 0001's Decision sentence on the speed stage, then design.md line 52 and CONTEXT.md **Speed stage** (line 36).
- [CONTEXT.md](../../CONTEXT.md): **Grade cap** (line 14) gains grade 2; **Speed stage** (line 36) says grade 2 gets none; **Grade complete** (line 54) says what grade 1 complete means (section 4) and that grade 2 is then the top grade.
- `src/engine/skills.ts`: `Grade = 'K' | '1'` (line 8) gains `'2'`; `skillsForGrade` (line 484) gives a grade 2 profile every skill; the comment on line 2 ("The two skill maps").
- The placement rule, for a grade 2 child (decided 2026-11-21, point 1 above: every unplayed grade 1 and kindergarten skill, today's mechanism and number of questions); to build in slice 0 ([engine.md](../engine.md), "Grade 1 placement"; `src/engine/state.ts` line 181, `wantsPlacement`).
- The Grade button and grade panel: three grades, not a switch between two (`src/app/grown-up.ts` lines 73, 161, 191 to 245; [app note 49](../app/49-the-grown-up-menu-progress-screen-and-grade.md)); the banner's line that grade 1 is the top grade.
- The progress screen's grade headings (`progressView` in `src/app/progress.ts`).
- `gradeChangeSummary` in the engine, which today knows only up to grade 1 and back to kindergarten ([engine.md](../engine.md), "Grade change").
- The tests and docs that pin grade lists: find them with `grep -rl "'1'" src --include=*.test.ts` at the time (adding-a-game.md, "Counts and lists that pin").

## 6. Decisions for the owner

Six: the five in the ticket and the mastery-creature roster. **The owner made all six on 2026-11-21 by accepting our recommendations** ("I'll go with all your recommendations"). The recommendations and their bases are ours; the owner agreed to them and did not write the reasoning. Where a basis rests on judgement it still says so.

### Decision 1: the grade 2 cap

- **Options.** (a) Widen to his grade 2 range, within 1,000, all at once. (b) Widen skill by skill, as each is built, each naming its exact questions, as grade 1 did. (c) Stop grade 2 at 100 for now.
- **Facts.** ADR 0001 sets a hard range per grade, and since 2026-11-11 it follows his placement, widened when the skill is built. His grade 2 starts at 20 and soon reaches 1,000 (G2 U1 T7); units 7 to 9 work to 999 and 1,000 (G2 U7 N; G2 U8 N; G2 U9 N). Units 1, 3, 4 and 6 stay within about 100. Grade 1 was widened twice, each time only for one skill's questions (ADR 0001, the two amendments of 2026-11-12).
- **Our recommendation:** (b). Agree within 100 first, for his units 1, 3, 4 and 6; agree within 1,000, for units 7 to 9, when those skills are reached. Basis: it follows his placement (ADR 0010) and the way grade 1 was widened; doing it in two steps is our judgement, so that nothing in the range is agreed long before any skill uses it.
- **Owner's decision, 2026-11-21:** our recommendation accepted. The grade 2 cap follows his placement and widens skill by skill, each skill naming its exact questions. Within 100 is agreed now (his units 1, 3, 4 and 6); within 1,000 is to be agreed when his units 7 to 9 are reached. Recorded in ADR 0001, amendment of 2026-11-21.

### Decision 2: which strands first

- **Options.** (a) His unit order, the existing games first: unit 1 and unit 3 in the existing games, then bar-model word problems as the first new game (unit 4), then on through his units. (b) All six games to 1,000 before any word problem. (c) Word problems first.
- **Facts.** His units run 1 to 12 in this order (index, section 1); unit 3 is "the heart" of his grade 2 work (G2 U3 N); his word problems rest on the calculation units before them (unit 4 follows unit 3; most printed unit 4 and unit 6 problems need regrouping, picture check). Units 7 to 9 come after units 4 to 6, so (b) would put three-digit work before his word problems, against his order. design.md's "Later" list named bar-model word problems as the next strand (until 2026-11-21; it now says so through this page).
- **Our recommendation:** (a), as section 3 lays it out. Basis: his order (ADR 0010). Leaving his unit 2 until later is our judgement: he calls it a break from calculation (G2 U2 T7), it needs a new game, and the design names word problems first.
- **Owner's decision, 2026-11-21:** our recommendation accepted. His unit 1 tune-up and unit 3 in the existing games first, then bar-model word problems as the first new game, then on through his units, as section 3 orders them.

### Decision 3: what a child must finish before moving up

- **Options.** Section 4: A (keep as is), B (every gap item a grade 1 skill), C (split by what his grade 2 re-teaches).
- **Facts.** Section 4's table. The Grade button does not depend on grade complete; only the banner does (`src/app/grown-up.ts` lines 158, 191).
- **Our recommendation:** C. Each gap item becomes a grade 2 skill where his grade 2 re-teaches it: multiples of ten, shifting a ten within 100 and three addends first (unit 1); word problems to 20 as the first skills of the bar-model game (slice 9); the signs `<` and `>` with comparing in unit 7, which reviews them (G2 U7 T22 to T27); even and odd with his unit 2 strand; multiples of 100 with unit 8. Grade 1 gains no skill, and promotion stays an adult action. Basis: his grade 2 re-teaches every one of them, unit 1 being a tune-up of grade 1 methods (G2 U1 N); taking that as the place to teach them, rather than adding grade 1 skills, is our judgement. (An earlier draft made the signs a grade 1 skill; that broke this rule, since his unit 7 reviews them, and was dropped.) For Sparkle, section 4 says what this means.
- **Owner's decision, 2026-11-21:** our recommendation accepted (option C). "Grade 1 complete" stays as it is, the 31 skills solid; the gap items become grade 2 skills at the point his grade 2 re-teaches each, as section 4 option C lists; promotion stays an adult action.

### Decision 4: a speed stage within 20 in grade 2

- **Options.** (a) None: sums 11 to 20 stay at the strategy stage in grade 2 too, as design.md says for grade 1 (line 52). (b) A speed stage on the existing within-20 skills when the profile is in grade 2. (c) A separate grade 2 skill for facts within 20, with a speed stage.
- **Facts about him.** His units 8 and 9 assume facts to 10 "automatically" and to 20 "fluently" (G2 U8 T9, T10; G2 U9 T9, T10). He says it is crucial to know facts "with automaticity" by unit 8, with flash cards or fact games (G2 U8 T96), and suggests parents help a child memorise facts at home (G2 U1 T22). The digest's "from memory is not in his guide" is true of those words (digest section 4), but "memorize" is. In the five lesson practice steps tried, none of them grade 2, nothing was timed but the flash (R172, inferred from his software); he says never to rush a learner (R144); his games run clocks and add time for wrong picks (R155, R164).
- **Facts about the app.** The speed stage does not time answers: it flashes the picture down to 500 ms, and only first tries at 500 ms count ([engine.md](../engine.md), Interpretations 16 and 17; R178). Speed today follows the skill's grade, not the profile's: kindergarten skills keep their rule inside a grade 1 profile (engine.md, Interpretation 16). So (b) would be a new kind of rule; (c) fits the model as it is.
- **The evidence** ([time-pressure-and-fluency.md](../research/time-pressure-and-fluency.md)). Short, private, "beat your own score" practice on facts the child can already work out helped at-risk first graders more than untimed games: **moderate** that it helps, **weak** that timing itself, rather than the extra answers, is what helps (section 2; F1, F3). The trial was tutor-led, not a child alone on a tablet (F3). No experiment found shows timing causes maths anxiety at 5 to 8, and none shows it does not (F5 to F8). Strategy and competence before the clock is the WWC panel's advice, backed by the shape of its studies but not tested: no experiment varies when the clock comes in (F12); the page's verdict on that sub-question is "follow the author", weakly (section 5). Every study is about timing the answers; nothing tests a flash-time speed stage like ours.
- **Against the decisions in force.** (b) and (c) both conflict with ADR 0001's Decision ("The speed stage applies only within 5 (kindergarten) and within 10 (grade 1)"), with design.md line 52 and with CONTEXT.md **Speed stage** (line 36). Either needs that ADR sentence changed first (AGENTS.md, Hard constraints), then design.md and CONTEXT.md. R178 allows only a picture's display time to shrink, which our speed stage is; it also records a private "beat your own best" round, the form the evidence tests, as not adopted and needing its own ADR (owner decision, 2026-11-19).
- **Our recommendation:** (a) for now: no speed stage within 20 when grade 2 starts, and the question taken up again after unit 3. If the owner then wants one, (c) is the form we would suggest: a separate grade 2 skill, opened only once the within-20 strategy skills are mastered, after the ADR 0001 sentence is changed. Basis: his grade 2 wants facts to 20 fluent and memorised (above), but the evidence is moderate at best, tutor-led, and about timed answers, not about a shrinking picture, so it does not show our form helps; and it would change a hard constraint. Preferring (c) to (b) is our judgement: it keeps the rule that a skill's speed follows its own grade. This is weaker than the first draft of this page, which recommended (c) outright.
- **Owner's decision, 2026-11-21:** our recommendation accepted. No speed stage within 20 for now; looked at again after his unit 3. ADR 0001's sentence on the speed stage stands unchanged.

### Decision 5: Steady scale in grade 2

- **Options.** (a) It ends at grade 1. (b) Extend it into grade 2 with larger numbers or taking away, as our own.
- **Facts.** His grade 2 has no scale or seesaw (`teacher-guide/puzzles.md` lines 279, 580; section 1 above). Its nearest grade 2 work is judging written equations true and equations with two operations (G2 U2 N; G2 U8 N; G2 U9 N). Under ADR 0010 a game teaches as he does; a part that is not his needs cited evidence and the owner's agreement. [equal-sign-and-left-right.md](../research/equal-sign-and-left-right.md) is the research page that would be the start for (b); we did not find in it a case for grade 2 scale work in particular.
- **Our recommendation:** (a). Basis: his grade 2 has none (ADR 0010). Extending it would be ours and would need its own cited evidence and the owner's agreement.
- **Owner's decision, 2026-11-21:** our recommendation accepted. Steady scale ends at grade 1.

### Decision 6: the mastery-creature roster past 36 skills

- **Options.** (a) Keep 12 mastery creatures per world and let the deal go round a fourth time; rewrite the app.md sentence and its test so they hold for any number of skills. (b) Add mastery creatures to each world (a theme decision, with art). (c) Give grade 2 its own mastery creatures.
- **Facts.** Each mastered skill earns one of 12 mastery creatures, dealt in order, round after round; repeats were accepted by the owner on 2026-11-11 ([app.md](../app.md), "Rewards"). The test pins 31 skills (`src/theme/themes.test.ts` line 94) and its sentence can say at most 36 (lines 23, 38; [adding-a-game.md](../agents/adding-a-game.md)). Filling the roster is "a separate owner decision" (themes.test.ts line 91; app.md, "Rewards"). The mastery creature is the only reward tied to mastery, and nothing earned is removed ([ADR 0008](../adr/0008-rewards-never-removed-never-tied-to-speed.md)). Under section 3's order the 37th skill is reached in slice 6.
- **Our recommendation:** (a) before slice 6, with (b) left as a separate theme decision whenever the owner wants it. Basis: judgement. (a) changes one sentence and one test and nothing the child sees; with 30 grade 2 skills in Group A and up to 31 in Group B, the app would reach 61 to 92 skills, and each creature would come round five to eight times, which is the case for (b) or (c) later.
- **Owner's decision, 2026-11-21:** our recommendation accepted. Keep 12 mastery creatures per world; rewrite the sentence in app.md and its test in `src/theme/themes.test.ts` before the 37th skill (slice 5). More creatures stay a separate theme decision.

## 7. Limits

- **Not obtained:** his workbook PDFs (student workbook, Problems of the Day, puzzle booklets, assessments) and his videos. The owner chose to skip them on 2026-11-19 ([reference/greg-tang/README.md](../../reference/greg-tang/README.md), "Not obtained"). Grades 3 to 5 were not extracted.
- **Thin units:** unit 2 (its puzzles are text only), unit 11 and unit 12 (two lessons) (digest, section 6). Their Group B rows are the least certain.
- **Text-only puzzles:** four of his grade 2 puzzles have no picture (index, section 5). None is used here.
- **Not read for this page:** every `text.md` line in full. The rows cite the lines read; the rest of each unit was read through its notes. No `.mhtml` was opened.
- **What the picture check could not settle:** its CANNOT TELL list ([picture-check.md](../../reference/greg-tang/teacher-guide/grade-2/picture-check.md)), among them what grey numbers mean on a skip-counting page, whether "m" is metres, and several clock times. It also showed that his frames fill in no one order and that his bonds take several forms, so the pictures cannot settle how our grade 2 frames fill or which bond form to draw (R54 keeps one bond shape).
- **Ranges marked judgement** (the bounds of `g2-subtract-two-digit`, the three-digit shifts, the several-addend total) are ours, written to make each skill's questions exact. His examples are given beside each.
- **Not checked against the code:** how much of each Group A row the existing pictures can draw. Every three-digit row needs a new picture (section 2, unit 7).
