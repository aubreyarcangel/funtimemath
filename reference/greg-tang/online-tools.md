# tangmath.com online teaching tools: step-by-step record

Walked through 2026-11-19, signed in (owner's own account), described in words from the live screens, nothing downloaded. No account data is recorded. The Worksheets panel was not opened. No Start button (practice or game) was pressed and no score was recorded.

How it was done: each Teach URL was opened in the built-in browser, the view was zoomed out with the "Zoom Out" button four times so the whole sequence fits, and the forward arrow was pressed one step at a time with a screenshot after each press. "Step" below means one press of the forward arrow. The browser pane swallows clicks while the page is still loading (a spinner shows for a second or two), so a few early presses showed no change; every sequence below was still carried to its final state unless noted.

Lessons and buttons actually opened (everything else is under "Not reached"):

- Grade 1: lesson 31 (C1, C2, C3), 41 (C), 43 (C, P, A), 44 (C, P, A), 56 (C, P, A), 57 (C, P), 58 (C, P), 59 (C, P), 95 (C), 102 (C1, C2), 103 (P1, P2), 110 (C), 111 (P, A), 116 (C, P, A).
- Kindergarten: lesson 25 (C1), 56 (C), 67 (C), 74 (C, P), 79 (P), 86 (P1), 90 (C), 91 (P), 112 (C).
- Grade 2: lesson 4 (C1), 5 (P1), 79 (C), 100 (C).

---

## 0. How the tool shell works (applies to every lesson below)

- URL pattern: `https://tangmath.com/tool?mode=teach&grade=G&lesson=LLL&teach=teach-c` (also `teach-c1`, `teach-c2`, `teach-c3`, `teach-p`, `teach-p1`, `teach-p2`, `teach-a`, `teach-a1`). The shell rewrites `lesson=041` to `lesson=41`.
- Stage dropdown (top left) reads "Lesson G-N: Concrete", "Concrete 1", "Concrete 2", "Pictorial", "Abstract". For a lesson that has Teach C, P and A the dropdown holds exactly those three (checked on lesson 43). The dropdown only switches between the buttons that lesson has.
- Top bar: stage dropdown, Customize, Worksheets, Zoom In, Zoom Out, blue "New Problem", back arrow, forward arrow. Teach mode is watch-only: the blanks on screen are not typed into. The teacher's script fills them. "New Problem" re-rolls the numbers.
- Every step is an orange highlight on the blank or object about to be filled, followed by the filled value. A highlighted blank (pale orange block) appears one press before its value. The last press only fills the equation answer and further presses change nothing.
- A fourth dropdown behind Customize ("load-teach-option") offers: Teach C / Teach P / Teach A (or C1.. etc.), Custom, Practice C / Practice P / Practice A (also numbered). A "Practice" URL (`teach=practice-c`) shows the same problem with a green "Start" button under it and a blue arrow only. Start was NOT pressed. So no answer feedback (right or wrong) was seen, because the only places the tool asks the learner for answers are behind Start. See "Unclear".
- Customize (opened, nothing saved; opening it changes the URL to `teach=custom&cpa=c&selects=...`): see per-lesson notes. For Add/Subtract make-ten lessons it shows the title "Add & Subtract Make 10 or Less" with a C / P / A radio, an Add / Subtract dropdown and a Method dropdown. For the flash lessons it shows the title "Count Quantify Subitize" with range, model, task and timing dropdowns.
- All teach tools share one engine. The numbers are random per page load; the ones recorded here are the ones that happened to be drawn.

### Make-ten "Method" mapping (Customize, lesson 41 page; Add)

| Method | Title line printed | Teach button that uses it |
|---|---|---|
| Method A | "Use the **Make 10 with Left** strategy." | G1 41 (C), 42 (P, A) |
| Method B | "Use the **Make 10 with Right** strategy." | G1 43 |
| Method C | "Use the **Make 10 with 5s** strategy." | G1 44 |
| "Method A, B or C Random" | any of the three | n/a |

Also in the Customize list for that tool: operation Add or Subtract, and a number-range dropdown: "Single Digit 10-20", "Make 20", "Single Digit 20-60", "Make 30-50", "Single Digit 60-100", "Make 60-90", "Make 100", "Make 100s". C, P, A radios let the same problem be shown at each stage.

---

# GRADE 1

## Grade 1, lesson 41 "Add using the Make 10 with Left Strategy using Ten Frames"

### Teach C (`...grade=1&lesson=041&teach=teach-c`), stage "Lesson 1-41: Concrete"

Layout: title line, then the equation, then two ten frames side by side, then two prompt lines.
- Frames: each 2 rows by 5 columns, horizontal (wide), left frame blue counters, right frame pink counters, about 55 px cells at the zoom used, gap between the frames about one cell wide. Counters are plain circles. Each frame fills top row left to right, then bottom row left to right.
- Colour meaning: blue = first addend (left frame), pink = second addend (right frame). Counters moved over keep their pink colour inside the blue frame.
- Equation "6+6=___" is centred above the frames, large; the blank is underlined.
- Prompts below, left aligned under the frames: "Add how many to make 10? ___" then "Add how many more? ___".

Steps (example 6 + 6; left frame is always the one that gets topped up to 10, so with unequal addends the bigger addend is on the left):
1. Start: both frames drawn, equation blank, both prompts blank. (First press after load may do nothing.)
2. Dashed empty circles appear in the empty cells of the left frame (4 dashed cells: bottom row cells 2-5). First blank ("Add how many to make 10?") turns orange.
3. "4" is written in the first blank.
4. The last four counters of the right frame (top-row cells 3-5 and bottom-row cell 1) are outlined with a thick border.
5. Those four counters move: the dashed cells in the left frame fill with pink counters (now 10 in the left frame) and the four right-frame cells they left turn to hatched ghost marks.
6. The two remaining right-frame counters get thick outlines and the second blank ("Add how many more?") turns orange.
7. "2" is written in the second blank.
8. The equation blank is filled: "6+6=12" (answer underlined).
No further change after step 8. No answer is typed by the learner.

Customize for this button: same panel as the Method table above (Add, Method A).

## Grade 1, lesson 43 "Add using the Make 10 with Right Strategy"

### Teach C (`...lesson=043&teach=teach-c`), "Lesson 1-43: Concrete"
Same screen as lesson 41 C, but the title is "Use the **Make 10 with Right** strategy." and the larger addend sits in the RIGHT frame (example 5 + 6: left frame 5 blue on the top row, right frame 6 pink: top row 5 + bottom-row cell 1). The right frame is the one topped up.
Steps: (1) start; (2) dashed circles in the right frame's four empty bottom-row cells, first blank "Add how many to make 10?" turns orange; (3) "4" written; (4) the four rightmost counters of the LEFT frame ghost out (hatched) and four counters appear in the right frame's dashed cells, drawn blue with a thick outline, so the moved counters keep the blue of the frame they came from; (5) the one remaining left counter gets a thick outline, the outline on the moved ones goes away, second blank "Add how many more?" orange; (6) "1" written; (7) equation answer "5+6=11". Prompts are the same two lines as lesson 41.

### Teach P (`...teach=teach-p`), "Lesson 1-43: Pictorial"
Shows: title "Use the **Make 10 with Right** strategy.", equation "6+9=___", and under the 6 a number-bond "house": a small roof (inverted V) whose apex touches the first addend, two empty boxes under the roof side by side. Total is NOT drawn above; the bond hangs from the smaller addend (the one that gets split).
1. Start: bond with two blank boxes under the "6" of "6+9". (First press shows no change.)
2. Right box turns orange.
3. "1" appears in the right box.
4. Left box turns orange, then (same press or next) "5" appears in it, so 6 = 5 | 1.
5. Orange oval drawn around the 9 and the 1 (links 9 + 1), and "9+1=10" printed below in orange.
6. The line "9+1=10" turns black; a second line "10+5=15" appears below it in orange.
7. Equation blank is filled: "6+9=15", oval turns black.

### Teach A (`...teach=teach-a`), "Lesson 1-43: Abstract"
Equation only, no pictures. Example "3+9=___".
1. Equation shown.
2. "9+1=10" appears in orange below.
3. "10+2=12" appears in orange on a second line; first line turns black.
4. Answer "12" is written in the blank.

## Grade 1, lesson 44 "Add using the Make 10 with 5s Strategy"

### Teach C (`...lesson=044&teach=teach-c`)
Title "Use the **Make 10 with 5s** strategy." Equation "7+6=___". Two ten frames side by side (same layout and colours as lesson 41; 7 = 5 top + 2 bottom, 6 = 5 top + 1 bottom). Under them three equation-like lines, left aligned:
- "A number bond for 7:  5 + ___" with the 5 pre-filled and large.
- "A number bond for 6:  5 + ___" with the 5 pre-filled.
- "What is the total?  ___ + ___" (two blanks).
Steps:
1. Start (all as above).
2. Blank after the first 5 turns orange.
3. "2" written (7 = 5 + 2).
4. Blank after the second 5 turns orange.
5. "1" written (6 = 5 + 1).
6. First blank of "What is the total?" turns orange.
7. Both top rows of five (the two fives) get a bold rounded outline around each full top row (in both frames).
8. "10" is written in the first total blank.
9. Second total blank turns orange.
10. "3" written (2 + 1).
11. Equation answer written: "7+6=13".

### Teach P
Title "Use the **Make 10 with 5s** strategy." Equation "8 + 9 = ___" shown with two number bonds, one under each addend (roofs, two boxes each). Steps: both bonds drawn blank; left bond's left box "5" (right box orange); "5 | 3" (8 = 5 + 3); right bond highlighted; "5" then "5 | 4" (9 = 5 + 4); the two fives turn orange and "5+5=10" appears in orange; threes/fours turn orange: "3+4= 7"; "10" in the first line turns orange, "10+7=17" appears; equation answer "17" is written.

### Teach A
Example "8+6=___". Steps: "5+5=10" orange; "3+1= 4" orange on the second line; "10+4=14" orange on the third line; answer "14" written.

## Grade 1, lesson 56 "Subtract within 20 using the Place Value Strategy" (strategy is printed "Expanded Form")

### Teach C (`...lesson=056&teach=teach-c`)
Title "Use the **Expanded Form** strategy." Equation "18−7=___". Two ten frames stacked vertically (not side by side): top frame full of 10 blue counters (2 rows by 5 columns), second frame holds the ones (8 counters: top row 5, bottom row 3). Prompts under: "What is 8 take away 7? ___" and "What is 18 take away 7? ___".
1. Start.
2. First blank turns orange.
3. All counters of the second frame turn orange (the ones are selected).
4. Seven of the eight counters are hatched out (take-away), leaving the first cell (top-left) in orange.
5. "1" written in the first blank.
6. Second blank turns orange.
7. "11" written (10 + 1).
8. Equation answer "18−7=11".

### Teach P
Equation "19−8=___", number bond under the 19 (roof, two boxes). Steps: bond drawn; both boxes highlighted; "10 | 9" written (tens first); orange oval around the 9 and the 8; "9−8= 1" printed; "10+1=11" printed below in orange; answer "11" written in the blank and the oval goes black.

### Teach A
"19−5=___"; "9−5= 4" (orange); "10+4=14" (orange); answer "14".

## Grade 1, lesson 57 "Subtract using the Make 10 Strategy"

### Teach C (`...lesson=057&teach=teach-c`)
Title "Use the **Make 10** strategy." Equation "14−6=___". Two vertical-stacked ten frames: top full (10 blue), second 4 blue (top row 4). Prompts: "Subtract how many to make 10? ___", "Subtract how many more? ___".
1. Start. 2. First blank orange. 3. "4" written and the four ones in the second frame hatch out. 4. Second blank orange. 5. "2" written and the last two counters of the top frame (bottom row, cells 4-5) hatch out. 6. Equation answer "14−6=8".

### Teach P
Equation "17−9=___", bond under the 9 (the subtrahend splits). Steps: bond drawn; left box highlights and "7" written; right box highlights and "2" written; orange oval from 17 to the 7 and "17−7=10" in orange; line goes black; "10−2= 8" in orange; answer "8" written in the blank.

## Grade 1, lesson 58 "Subtract using the From 10 Strategy"

### Teach C
Title "Use the **From 10** strategy." Equation "16−9=___". Stacked frames as in lesson 57 (top: 10 blue; second: 6 blue). Prompts: "Take away 9 from the 10." and "How many are left? ___ + ___".
Steps: (1) start; (2) the sentence "Take away 9 from the 10." and all counters of the top frame turn orange; (3) nine of the ten top counters hatch out, leaving one (top-left, orange); (4) both blanks highlighted; (5) "1" and "6" written ("1 + 6"); (6) equation answer "16−9=7".

### Teach P
Equation "18−9=___", bond under the 18: "10 | 8". Steps: bond drawn; both boxes highlighted; "10" and "8" written; oval around the 9 and the 10; "10−9=1" in orange; "1+8=9" in orange; answer "9" written.

## Grade 1, lesson 59 "Subtract using the Missing Part Strategy"

### Teach C
Title "Use the **Missing Part** strategy." Equation "15−6=___". Two stacked frames holding 15 blue counters (10 + 5). Prompts: "The total is ___.  One part is ___." and "What is the other part? ___".
Steps: (1) start; (2) first blank orange; (3) "15" written, second blank orange; (4) "6" written and the first six counters (top row of the top frame plus the first of its bottom row) get thick outlines; (5) third blank orange; (6) "9" written; (7) equation answer "15−6=9". The counters are not removed in this one; the outlined six stay in place.

### Teach P
Title "Use the **Missing Part** strategy." Equation "13−4=___" with, under it, a missing-addend equation "4+☐=13" and a number bond hanging under the empty box (the missing part is split into two). Steps: layout drawn; empty box orange; left box of the bond orange; "6" in the left bond box; right bond box orange; "3" in the right box; the empty box orange again; "9" written in the empty box. (Further steps would fill "13−4=9"; not observed.)

## Grade 1, lesson 31 "Subitize Teen Numbers using Ten Frames"

Three Teach C buttons with the same script and a different picture style. Customize for C1 opens "Count Quantify Subitize" with: range "10-20" (selected), model "Ten Frames: Emojis" (selected), task "Total & Make X" (selected), timing "Subitize: 2 sec" (selected). Customize for C2 and C3 differ only in the model: C2 = "Ten Frames: Shapes", C3 = "Ten Frames: Solids". Options in each dropdown: range 1-5, 6-10, 1-10, 10-20, 20-50, 50-100, 100-120, 10x, 20-100; model Ten Frames: Circles / Emojis / Shapes / Solids / Coins, Array: Emojis, Scattered: Emojis, Rods, Flats, Disks; task Trace, Identify, Total, Make X, Total & Make X; timing Static, Subitize: 3 sec, 2 sec, 1 sec, 1/2 sec. A second set of dropdowns for the P stage and a third for A (count up/down) is also in the panel.

### Teach C1 (`...lesson=031&teach=teach-c1`), "Concrete 1" (emojis; snakes appeared)
Layout: two ten frames STACKED vertically, each 2 rows by 5 columns, wide grey cells, no counter colour coding (emoji only). Below: "How many? ___" and "How many more make 20? ___". No equation.
1. A grey square with the words "Get ready to subitize!" sits where the frames will be; both prompts blank.
2. Banner replaced by two empty grey ten frames.
3. Emojis fade in, filling the top frame row by row (top row left to right, then bottom row left to right), then the second frame's top row, as faint ghost shapes.
4. All 15 emojis are shown, still faint. Order: top frame first and completely, then the second frame top row left to right; the second frame's bottom row stays empty.
5. First blank "How many?" turns orange (emojis still visible and now solid).
6. "15" written. (Emojis stayed visible in every screenshot, taken about a second after each press; a 2-second hide was not caught. The default "Subitize: 2 sec" is the flash length.)
7. Second blank turns orange.
8. "5" written (15 + 5 = 20).

### Teach C2: same sequence with pentagon shapes (pale blue). Observed 17 shapes: top frame full, second frame top row 5 plus 2 on the bottom row (bottom-row cells 1-2). Answer written "17" in the first blank. Second blank not reached in the walk.
### Teach C3: same sequence with sphere-like "solid" circles; 16 shown (second frame top row 5 plus 1). Reached the first highlighted blank.

---

## Grade 1, lesson 95 "Expanded Form to 100 with Ten Frames"

### Teach C (`...lesson=095&teach=teach-c`)
Number "91" in large type at top, centred. Below it filled vertical ten frames: each frame 2 columns by 5 rows, narrow, pink discs fully covering each frame (9 tens): first row of 5 frames, second row of 4 full frames, then the ones frame in the fifth position of the second row holding 1 blue disc at the bottom of its first column (the ones frame is the same size as a tens frame). No roof/bond is drawn. Under the frames: two blanks side by side with labels "tens" and "ones" printed small underneath a second pair of blanks, plus one wide blank across the bottom.
1. Start.
2. First pair of blanks (expanded form) turns orange.
3. "90" and "1" written.
4. Second pair (labelled "tens", "ones") turns orange (first of the pair).
5. "9" written under the 90.
6. "1" written under the 1; the wide bottom blank turns orange.
7. The wide bottom blank is filled "9 ten 1" (number-nickname form, "9 ten 1").

---

## Grade 1, lesson 102 "Shift 10 with Base 10 Discs"

### Teach C1 (`...lesson=102&teach=teach-c1`)
Title "Start with expanded form. Shift 10." Big number "83" with a roof (number bond, total above) leading to two vertical ten frames (tens left, ones right), each 2 columns by 5 rows. Under the frames: two blanks (expanded form row) and two more blanks (result row).
- Colour: pink discs printed "10" = tens; blue discs printed "1" = ones; a pink "10" disc appears in the ones frame after the shift.
- Fill order here: tens frame fills the RIGHT column completely first (5 discs top to bottom), then the LEFT column fills bottom-up (3 more, left column rows 3-5 for 8 tens). Ones frame: the RIGHT column fills from the bottom up (3 ones at rows 3-5).
Steps:
1. Start (frames and blanks, nothing filled).
2. First pair of blanks turns orange.
3. "80" and "3" written.
4. Cell of the topmost ten in the left column highlights.
5. An X is drawn over that ten and a "10" disc appears in the ones frame (bottom-left cell, left column last row).
6. Second row of blanks turns orange.
7. "70" and "13" written.
(No further change.)

### Teach C2 (`...teach-c2`)
Title only "Shift 10." (no "Start with expanded form"). Number "53". Same frames. Only ONE row of blanks under the frames. Observed (with the early presses lost to page load): the top ten of the tens frame crossed out with an X and a "10" disc added to the ones frame; blanks highlighted; "40" and "13" written. The ones were three discs in the right column bottom-up; tens 5 filled the right column fully.

## Grade 1, lesson 103 "Shift 10 with Number Bonds"

### Teach P1 (`...lesson=103&teach=teach-p1`)
Title "Start with expanded form. Shift 10." Number "85", roof, two blank parts, then a second row of two blanks. Steps: (1) start; (2) first pair orange; (3) "80" and "5" written; (4) second pair orange; (5) "70" and "15" written. No frames, no discs.
### Teach P2
Title "Shift 10." only, number "56". One row of blanks under the roof. Steps: start; blanks orange; "40" and "16" written. (Skips the expanded form row.)

---

## Grade 1, lesson 110 "Add using the Make 10s Strategy with Base 10 Blocks"

### Teach C (`...lesson=110&teach=teach-c`)
Title "Use the **Make 70** strategy." Equation "66+9=___". Picture: the left addend as base-ten rods (blue), with a dotted vertical separator between the tens and the ones: 6 tall blue rods (tens) and one ones column holding 6 blue unit squares from the bottom (with 4 empty slots above, drawn). A "+" sign. Right addend: one pink column holding 9 unit squares (with one empty slot at the top). Prompts: "Add how many to make 70? ___" and "Add how many more? ___".
1. Start.
2. First blank orange.
3. The four empty slots at the top of the blue ones column get thick outlines.
4. "4" written.
5. The top four squares of the pink column get thick outlines.
6. Those four squares hatch out of the pink column and four pink squares appear in the empty slots of the blue column (now a full 10 column, blue 6 + pink 4).
7. Second blank orange.
8. "5" written; equation answer "66+9=75".

### Teach P (lesson 111, the next "Make 10s" button; see below).

## Grade 1, lesson 111 "Add using the Make 10s Strategy with Number Bonds"

### Teach P (`...lesson=111&teach=teach-p`)
Title "Use the **Make 90** strategy." Equation "86+9=___", bond under the 9: parts "4 | 5". Steps: bond drawn; left box orange; "4" written; right box orange; "5" written; orange oval around the 86 and the 4 and "86+4=90" in orange; line goes black; "90+5=95" appears in orange; answer "95" written.
### Teach A
Title "Use the **Make 70** strategy." "69+3=___". Steps: "69+1=70" orange; "70+2=72" orange on a second line; answer "72" written.

## Grade 1, lesson 116 "Add within 100: No Regrouping" (first two-digit plus two-digit lesson in unit 10)

### Teach C (`...lesson=116&teach=teach-c`)
Number "73 + 24" with a roof over each number. Under each roof a pair of vertical frames (tens, ones), each 2 columns by 5 rows. Tens (pink discs labelled "10"): for 73, left column full (5) plus right column bottom 2; for 24, left column bottom 2. Ones (blue discs labelled "1"): right column bottom-up (3 for 73, 4 for 24). Under: three blank equation rows: "___+___=___", "___+___=___", "=___".
Steps:
1. Start.
2. Both tens frames turn orange-tinted and row one fills in orange "70 + 20 = ___".
3. "90" written.
4. Both ones frames tinted; row two "3 + 4 = ___" in orange.
5. "7" written.
6. Row three "90 + 7 =" in orange.
7. "97" written.
8. All rows go black.

### Teach P
"54 + 14". Under each number a bond (roof, two boxes). Three blank equation rows below. Steps: first bond's boxes highlight; "50 | 4"; second bond highlights; "10 | 4"; row one in orange "50 + 10 = ___" with the 50 and 10 turned orange; "60" written; ones turn orange, row two "4 + 4 = ___" ; "8"; row three "60 + 8 =" orange (answer 68 expected).

### Teach A
"63 + 21 = ___". Steps: "60 + 20 = 80" orange; "3 + 1 =" orange on a second row, then "4"; third row "80 + 4 =" orange; (answer 84 expected).

---

# KINDERGARTEN

## Kindergarten, lesson 25 "Subitize to 5 Part I"

### Teach C1 (`...grade=0&lesson=025&teach=teach-c1`)
Customize: range "1-5", model "Ten Frames: Emojis", task "Total", timing "Subitize: 2 sec" (all selected); same option lists as lesson 31 above.
Layout: ONE five-frame: a single row of 5 equal cells (about 55 px each); prompt "How many? ___" below it.
1. A grey banner "Get ready to subitize!" where the frame will be; the prompt is blank. (First press may do nothing while loading.)
2. The banner is replaced by the empty five-frame.
3. Faint emoji ghosts fade into the first cells, left to right (4 for this problem).
4. Four pear emojis are visible, in cells 1-4, cell 5 empty.
5. "How many?" blank turns orange.
6. "4" written. Emoji stayed on screen at each screenshot; the 2-second flash was not directly caught.
(C2 not opened.)

## Kindergarten, lesson 56 "Shift 1 Strategy"

### Teach C (`...grade=0&lesson=056&teach=teach-c`)
Layout: the total "5" at the top with a roof (inverted V) under it, then two five-frames (single rows of 5) side by side directly under the roof: left holds 5 blue counters, right is empty. Beneath, a stack of five rows, each row two blanks side by side (left, right).
Steps:
1. Start, all blanks empty.
2. "5" and "0" appear in the first row.
3. Second row's two blanks turn orange.
4. The last (fifth) counter of the left frame turns orange.
5. An X is drawn over that counter.
6. A blue counter appears in the first cell of the right frame (ghost X remains on the left).
7. "4" and "1" written in row two, third row highlights.
(The rest of the list, 3|2, 2|3, 1|4, 0|5, was not walked.)

## Kindergarten, lesson 67 "Subitize Numbers to 10 with Ten Frames: Part I"

### Teach C (`...lesson=067&teach=teach-c`)
Customize: range "6-10", model "Ten Frames: Emojis", task "Total", timing "Subitize: 2 sec".
Layout: one ten frame, 2 rows by 5 columns, horizontal, filled top row left to right then bottom row left to right; "How many? ___" below.
Steps: banner "Get ready to subitize!"; empty ten frame; faint emoji ghosts appear (8 here: top row 5, bottom row 3); "How many?" blank orange; mushrooms in full colour with "8" written. Only one row of emojis is used per problem; no equation.

## Kindergarten, lesson 74 "Number Bonds using the Shift 1 Strategy"

### Teach C (`...lesson=074&teach=teach-c`)
Same table as lesson 56 C but with TEN frames: total "6" with a roof over two ten frames side by side (each 2 rows by 5 columns); the left frame holds 6 blue counters (top row 5, bottom row 1), the right is empty.
Steps: start; "6" and "0" appear in row one; row-one blanks turn orange and the second row waits; the last counter (bottom row, cell 1) turns orange; X drawn over it; a blue counter appears in the first cell (top-left) of the right frame; "5" and "1" written in row two; row three turns orange.
So the shifted counter always comes from the end of the left frame's fill order and lands on the start of the right frame's fill order.

### Teach P (`...teach=teach-p`)
No frames. Two bond tables side by side, each headed by the total (here "8") above a roof with two parts: left table starts "8 | 0", right table starts "0 | 8" (mirror). Under each, a column of pairs. Steps: start; left pair of blanks orange; "7" and "1" written; right pair orange; "1" and "7" written (mirror order); next row orange.

## Kindergarten, lesson 79 "Find the Total using Number Bonds & Ten Frames"

### Teach P (`...lesson=079&teach=teach-p`)
A circle number bond: a big empty circle on top labelled "total", two circles below it labelled "part", parts pre-filled (example 1 and 8), and one ten frame (2 by 5 horizontal) below the bond.
1. Start (bond with parts, empty ten frame).
2. First part's "1" turns orange.
3. One white (outline only) circle appears in the first cell, top-left.
4. Second part "8" turns orange.
5. Eight grey circles with orange outlines fill the next cells (top row cells 2-5, then bottom row cells 1-4), in fill order.
6. The big total circle turns orange.
7. "9" appears in the total circle; the grey circles keep their orange outline.
Colours: first part white, second part grey; the total is the highlighted big circle.

## Kindergarten, lesson 86 "Find the Missing Part with Number Bonds & Ten Frames"

### Teach P1 (`...lesson=086&teach=teach-p1`)
Circle bond: total "6" is shown in the top circle, one part "3" shown, the other part circle empty, plus an empty ten frame below. Labels "total" and "part" are small.
1. Start.
2. Six empty circle outlines appear in the ten frame (top row 5, bottom row cell 1).
3. The first three turn blue (colour of the known part).
4. The remaining three turn pink/red.
5. A faint "3" fades into the empty part circle (pink), then it becomes solid.

## Kindergarten, lesson 90 "Count Backward with Sets & Digits" (unit 8; it is a counting-back lesson, not a take-away)

### Teach C (`...lesson=090&teach=teach-c`)
Title "Count down from 6. Draw lines to connect." Five scattered dot groups in different colours (red 6, yellow 3, purple 4, blue 5, green 2). A black line is drawn from one group to the next in count-down order, each group in turn tinted pale orange as it is selected: first red to blue (6 to 5), blue to purple (5 to 4), purple to yellow (4 to 3), yellow to green (3 to 2).

## Kindergarten, lesson 91 "Find the Unknown Part with Number Bonds" (first take-away-style lesson in unit 8)

### Teach P (`...lesson=091&teach=teach-p`)
Circle bond with total "10", one part "1", one blank part; empty ten frame below.
1. Start.
2. Ten empty circles fill the whole ten frame, the total "10" turns orange.
3. The part "1" turns orange.
4. The last cell (bottom right) is hatched out with a slash.
5. The blank part circle is highlighted.
6. "9" written in the blank part; the remaining nine circles outlined orange.

## Kindergarten, lesson 112 "Model Numbers with Vertical Ten Frames & Number Bonds" (the "1 ten 8" style teen-number lesson)

### Teach C (`...lesson=112&teach=teach-c`)
Number "18" at the top (no roof drawn in this stage). Two vertical ten frames side by side, each 2 columns by 5 rows: left frame full of 10 pink counters, right frame 8 blue counters (left column 5, then right column bottom 3). Two blanks below.
1. Start.
2. (no visible change).
3. First blank turns orange and "10" is written.
4. Second blank turns orange, "8" written.
(Final state "10   8".)

---

# GRADE 2

## Grade 2, lesson 4 "Shift 10 with Base 10 Discs"
### Teach C1 (`...grade=2&lesson=004&teach=teach-c1`)
Identical to Grade 1 lesson 102 C1 (title "Start with expanded form. Shift 10."), number "77": tens frame right column full plus left column bottom 2; ones frame right column full plus left column bottom 2. Steps: blanks orange; "70" and "7"; top ten of the left column highlighted; X over it and a "10" disc appears in the ones frame (left column, above the two ones); second row blanks orange; "60" and "17".

## Grade 2, lesson 5 "Shift 10 with Number Bonds"
### Teach P1 (`...lesson=005&teach=teach-p1`)
Title "Start with expanded form. Shift 10." "85", roof, expanded form blanks: "80" and "5" (shown with orange highlight), then "70" and "15". Same as Grade 1 lesson 103 P1.

## Grade 2, lesson 79 "Shift 10 to Regroup"
### Teach C (`...lesson=079&teach=teach-c`)
Title "Start with expanded form. Shift 10." Number "354" with a three-branch bond, three vertical frames: hundreds (green discs labelled "100", 3 discs in the right column bottom), tens (pink "10", 5 discs in one column), ones (blue "1", 4 discs in one column from the bottom). Rows of blanks: three expanded-form blanks and three result blanks.
Steps: frames and blanks shown; "300", "50", "4" written; the topmost ten crossed out with an X and a "10" disc placed on top of the ones; second row blanks orange; "300", "40", "14" written.

## Grade 2, lesson 100 "2-Digit Subtrahends: Shift 10"
### Teach C (`...lesson=100&teach=teach-c`)
"498 − 149": two numbers side by side, each with a three-branch roof over three frames (hundreds green, tens pink, ones blue). 498: 4 hundreds, 9 tens, 8 ones; 149: 1 hundred, 4 tens, 9 ones. Under: three blank equation rows "___−___=___", plus a total row.
Steps: start; hundreds frames highlight; tens frames highlight; ones frames highlight; the top ten of the tens frame in 498 is crossed out with an X and a "10" disc appears in 498's ones frame; hundreds row "400 − 100 =" in orange; "300".

---

# Cross-lesson findings

- Frame colour/role: blue = first group, pink = second group or moved group, orange highlight = what the teacher is about to fill or point at (orange is a highlight, not a value colour).
- Equation location: concrete make-ten lessons put the equation above the frames; place-value lessons put the number (not an equation) above a bond; written blanks always sit below the pictures.
- Bond shape: two kinds. (a) Roof shape (inverted V, two boxes) in teen/ten tools, used for P stages; total is the item the roof hangs from (above) in place-value lessons; in make-ten P lessons the roof hangs from the addend being split. (b) Circle bond (circle on top labelled "total", two circles below labelled "part") in K number-bond lessons.
- The "first press does nothing" effect is page-load timing in the browser pane, not a hidden step.

## Where the tool contradicts itself (fill order)

1. Tens frames (2 columns by 5 rows, vertical): G1 lesson 102 and G2 lessons 4, 79 fill the RIGHT column first, then the left column bottom-up; G1 lesson 116 fills the LEFT column first (left full, then right column bottom-up); K lesson 112 puts the tens fully in the left frame, and its ones frame fills the LEFT column first then the right column bottom-up; G1 lesson 102/G2 lesson 4 ones frame fills the RIGHT column bottom-up. Copy the specific lesson, not a global rule.
2. Horizontal ten frames fill the top row left to right, then the bottom row left to right everywhere seen. In "Make 10 with Left" the left frame is topped up; in "Make 10 with Right" the right frame is topped up, and the moved counters keep the colour of their source (pink in Left; blue in Right).
3. Shift-1 (K 56, K 74): the moved counter is the last of the left frame and lands in the first cell of the right frame; in K 74 bond tables the right table lists the mirror pairs.

---

## Not reached

- Grade 1: lesson 42 P/A (Make 10 with Left, number bonds; only in the earlier survey, not re-walked here); 38 (Subitize Teen Numbers using Base 10 Blocks, the other unit-3 flash lesson); the late steps of 31 C2 and C3; 109, 112 and 117-119 (other unit-10 buttons). Lessons 57, 58 and 59 have no A button, so none was missed there.
- Kindergarten: lesson 25 C2; 56 P; 74 end of sequence (rows after 5|1); 79 beyond step 7; 86 P2; 112 P; 103 C; K lesson 90 P1/P2; K unit 7 "find the total" lesson 77/78 C; the Teach A buttons for K (K 80, K 87).
- Grade 2: lessons 4 C2, 5 P2, 79 P, 80-82, 100 P, 101-106 (only 100 C was walked from the 100-106 range).
- Not opened anywhere: the Practice/Start screens (and therefore right/wrong answer feedback), the Worksheets panel, Customize "Save".
- Budget: about 150 browser calls were used.

## Unclear

- Answer feedback (right/wrong) was not observed: teach mode does not ask for answers, and Practice mode has a "Start" button that was not pressed in case it records progress. Whether clicking a blank in teach mode accepts typing was not tested.
- The flash length (timing "Subitize: 2 sec" default, options Static / 3 / 2 / 1 / 1/2 sec) was read from Customize. A hidden-after-flash screen was not caught on camera: in every screenshot (taken roughly a second after each press) the emojis were still visible, so whether the counters disappear after 2 seconds in Teach mode or only in Practice was not confirmed.
- Grade 1 lesson 95: the position of the single "1" disc inside the ones frame (left or right column) was not verified at the zoom used; it sits in the bottom row.
- Grade 1 lesson 116 P and A final answer steps (68 and 84) were not displayed before the walk stopped; assumed.
- K lesson 112 had no visible change on the second press; whether that press performs a hidden animation is unknown.
- The page text of teach screens contains the hidden answers before they are revealed on screen; this was seen only as DOM text and not used.
