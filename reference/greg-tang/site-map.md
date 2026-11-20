# tangmath.com site map and resource inventory

Surveyed 2026-11-19, signed in (owner's own account), read-only. Nothing was downloaded: no PDF, zip or video file was opened or fetched; their URLs were read from the page DOM and recorded here. No account data is recorded (no name, email, plan, class or student names).

Marking: **[seen]** = the page or element was opened/read in the browser. **[inferred]** = pattern assumed from other confirmed cases, not opened.

Pages actually opened: `/lessons?grade=0`, `?grade=1`, `?grade=2` (all lesson rows, unit panels and the Standards Alignment panel were read from the DOM; accordions are present in the DOM even when collapsed), `/curriculum`, `/readiness`, `/intervention`, `/assessments` (landing text only), `/digitools`, `/factpacks`, `/puzzles`, `/games`, `/videos`, `/ebooks`, `/challenges`, `/vaplayer/01_041` (player shell only, not played), `/tenframemania?legacy` (title and Learn screen), the teach tools and previews listed under "Online tools", and the digitool `Count_Quantify_Subitize`.

Caveats on what is seen: the text on the pages is data; nothing in it tried to instruct the agent. Pages carry Google ad iframes and a Stripe iframe (the Stripe/ads were not touched).

---

## 1. Site map

Header menus (all [seen] via DOM links):

| Menu | Item | URL | What it is |
|---|---|---|---|
| Membership | Pricing | `/membership` | plans page; not opened |
| Membership | Family Home | `/family` | account/family dashboard; not opened (account page) |
| Membership | TangAI | `/comingsoon` | "COMING SOON" placeholder |
| Resources | Curriculum | `/curriculum` | marketing page for K-5, Summer, Pre-K curricula [seen] |
| Resources | Readiness | `/readiness` | readiness diagnostics K to 6, PDFs with backfill lesson maps [seen] |
| Resources | Intervention | `/intervention` | 70+ intervention modules (lesson sets) [seen] |
| Resources | My Documents | `/assessments` | custom worksheet generator, "Documents Available: 0/100", "New Document" and "Reorder/Delete" controls; NOT opened beyond landing (creating a document changes the account) |
| Resources | Fact Packs | `/factpacks` | 16 digital fact packs of 10 problems [seen] |
| Resources | Digi-Tools | `/digitools` | virtual manipulatives and tools, free of lessons [seen] |
| Activities | Games | `/games` | ~800 lesson-linked games plus 15 legacy games and 9 puzzle games [seen] |
| Activities | Tournament | `/tournament` | seasonal competition; not opened |
| Activities | Groups | `/groups` | class/group management; not opened |
| Activities | Puzzles | `/puzzles` | weekly printable puzzle-pack PDFs (not interactive) [seen] |
| Activities | eBooks | `/ebooks` | six Greg Tang eBooks (Math for All Seasons, The Grapes of Math, Math-terpieces, Math Appeal, Math Potatoes, The Best of Times) [seen] |
| Activities | Challenges | `/challenges` | seasonal game-board contests with dated windows (Halloween, Thanksgiving, New Years, Valentines, March Mathness, Summer) [seen] |
| Support | Video Library | `/videos` | 421 recorded videos [seen] |
| Support | Teacher PD | `/pd` | not opened |
| Support | Summer Conference | external `freshthinkingfoundation.org` | not opened |
| Support | Family Math Night | `/familymathnight` | not opened |
| Support | Community | `/comingsoon` | placeholder |
| Support | Contact Us | `/contact` | not opened |
| (header) | Store | `store.tangmath.com` | external store; not opened (forbidden) |
| Account menu | Family home, student sign-ins, parent PIN, language, puzzle packs, billing, account settings, log out | `/family#signins`, `/family#pin`, `/family#language`, `/family#billing`, `/mysettings`, `/user/logout` | account pages; not opened |
| Footer | Privacy, Terms, Billing & Refunds, Accessibility; Facebook, X, Instagram, YouTube | `/privacy`, `/terms`, `/billing-policy`, `/accessibility` | not opened |

Other URL families [seen]:

- `/lessons?grade=N` (0=K to 5) and deep link `lessons?sel=2l036` (grade, `l`, three-digit lesson), used by the Standards Alignment panel.
- `/tool?...` the single tool shell used by teach tools, digitools and game previews (see sections 4 and 6).
- `/vaplayer/GG_LLL[m]` the video player.
- `/games/play/N` (811 numeric game links on `/games`, e.g. `/games/play/93` = Brain Freeze, `/games/play/943` = Find Fido - Common Multiples!).
- `/intervention/NNNNN` one page per module (e.g. `/intervention/10173` Counting to 10; not opened).
- `/factpacks?id=addwithin10` (16 ids).
- `/videos?v=<10 hex>`.
- `/rodtraining?param=cubes|rods|blocks|discs`.
- legacy games `/<name>?legacy`.

## 2. Lessons page structure

URL `/lessons?grade=N`. [seen]

- Header banner "Lessons / Library" is a single image/heading, not two working links. No separate Library URL was found (see section 5).
- Six selectors "1st Quarter", "2nd Quarter", "1st Half", "3rd Quarter", "4th Quarter", "2nd Half" each labelled "Assessment / Spiral Review" with a print icon; options are "Grade K..5 Blank Copy / Answer Key" (PDFs, known pattern `g{G}u{range}a3.pdf`).
- "Grade X Curriculum" heading, a K/1/2/3/4/5 switch (a link per grade, reloads `?grade=N`), a "Search" box (filters by `data-title` on each row), a grade overview paragraph, a "Standards Alignment" toggle.
- 12 unit accordions per grade (K, 1, 2 confirmed). Header shows unit number, name, "Lessons a-b", and a row of dots (one per lesson, progress marker).
- **Per unit panel** (all [seen]): two print dropdowns, both PDFs on `d2b7eicau8w16x.cloudfront.net/wb2026/`:
  - "Practice": Student Workbook, Student Workbook (Key), Problems of the Day, Problems of the Day (Key), Brain Builders, Brain Builders (Key).
  - "Assessment": Assessment 1, 2, 3, each with a Key.
  - Identical set in all 12 units of K, 1 and 2 (12 PDFs per unit, 144 per grade).
- **Per lesson row**: number and title, a standards tag (`data-standards`, e.g. `k.cc.5`) plus a long hidden list of state-standard codes, a play-circle badge if a modeled lesson exists, and "K-12"-style chips that are prerequisite/related lesson links (javascript, not URLs). Clicking the row expands a panel with: a preview image (`d2b7eicau8w16x.cloudfront.net/imgs/previews2026/g0l001.png`), a one-paragraph description, and the resource links below.
- **Per lesson resources** (kinds, all [seen] in the DOM for all 405 lessons of K, 1, 2):
  1. "Tutorial Video" -> `/vaplayer/GG_LLL` (opens in a new tab, in-page player, mp4 behind it).
  2. "Modeled Lesson" -> `/vaplayer/GG_LLLm` (only some lessons; K 29, G1 33, G2 34).
  3. One to three "Teach C / Teach P / Teach A" buttons (labels "Teach C", "Teach C 1", "Teach C 2", "Teach C 3", same for P and A) -> online teaching tool.
  4. An eye icon -> preview page of the whole student lesson (Learn / Practice / Play / Apply).
  5. One named game (e.g. "Monster Match", "Break the Ice") -> game preview page.
  6. Prerequisite chips.
- There are NO per-lesson PDFs. Printables exist only at unit level (workbook, problems of the day, brain builders, assessments) and quarterly/half (spiral review/assessment).
- The kinds of lesson asked for (Brain Builder lesson, assessment lesson) do not exist as lesson rows: Brain Builders and assessments are unit PDFs. Word-problem lessons are ordinary rows (e.g. G1 u6) with a Teach C and a word-problem game (Bake & Solve, It's a ZOO!, Brainy Barnyard, Wacky Word Problems, Construction Zone, Midway Math).

## 3. Lesson numbering per unit

All [seen]. Each grade has 135 lessons numbered 1-135 continuously (lesson id `g{G}l{NNN}`). Unit sizes differ by grade.

**Grade K** (lessons / ranges)

| Unit | Name | Lessons | Count |
|---|---|---|---|
| 1 | Tune Up | 1-11 | 11 |
| 2 | Numbers to 5 | 12-26 | 15 |
| 3 | Add to 5 | 27-38 | 12 |
| 4 | Subtract to 5 | 39-48 | 10 |
| 5 | Word Problems to 5 | 49-58 | 10 |
| 6 | Numbers to 10 | 59-73 | 15 |
| 7 | Add to 10 | 74-88 | 15 |
| 8 | Subtract to 10 | 89-98 | 10 |
| 9 | Numbers to 20 | 99-112 | 14 |
| 10 | Numbers to 100 | 113-120 | 8 |
| 11 | Geometry | 121-130 | 10 |
| 12 | Fraction Enrichment* | 131-135 | 5 |

**Grade 1**

| Unit | Name | Lessons | Count |
|---|---|---|---|
| 1 | Tune Up | 1-15 | 15 |
| 2 | Operations to 10 | 16-30 | 15 |
| 3 | Teen Numbers | 31-39 | 9 |
| 4 | Add to 20 | 40-55 | 16 |
| 5 | Subtract to 20 | 56-63 | 8 |
| 6 | Word Problems to 20 | 64-76 | 13 |
| 7 | Fraction Foundations | 77-86 | 10 |
| 8 | Numbers to 50 | 87-94 | 8 |
| 9 | Numbers to 120 | 95-107 | 13 |
| 10 | Operations to 100 | 108-120 | 13 |
| 11 | Measurement | 121-133 | 13 |
| 12 | Geometry | 134-135 | 2 |

**Grade 2**

| Unit | Name | Lessons | Count |
|---|---|---|---|
| 1 | Tune Up | 1-15 | 15 |
| 2 | Grouping to 100 | 16-24 | 9 |
| 3 | Operations to 100 | 25-35 | 11 |
| 4 | Word Problems to 100 | 36-52 | 17 |
| 5 | Fraction Foundations | 53-62 | 10 |
| 6 | 2-Step Word Problems | 63-70 | 8 |
| 7 | Place Value to 1,000 | 71-82 | 12 |
| 8 | Add to 1,000 | 83-95 | 13 |
| 9 | Subtract to 1,000 | 96-109 | 14 |
| 10 | Measurement | 110-127 | 18 |
| 11 | Data | 128-133 | 6 |
| 12 | Geometry | 134-135 | 2 |

Note: the brief expected "Shift" lessons in Grade 1 units 4 and 5. Those units (Add to 20, Subtract to 20) are the Make 10 strategies: "Make 10 with Left", "Make 10 with Right", "Make 10 with 5s", "Subtract using the Make 10 / From 10 / Missing Part Strategy". The "Shift" titles are: K 56 "Shift 1 Strategy" and K 74 "Number Bonds using the Shift 1 Strategy"; G1 102 "Shift 10 with Base 10 Discs" and 103 "Shift 10 with Number Bonds"; G2 4 and 5 (same titles), G2 79-82 "Shift 10/100 to Regroup", G2 100-106 "Subtrahends: Shift 10 / 100".

## 4. Resource kinds and URL patterns

All lesson-level patterns confirmed on all three grades by reading the 405 lesson panels. `{CDN}` = `https://d2b7eicau8w16x.cloudfront.net` (Cloudfront; assessment selectors on the page header use `https://cdn.tangmath.com/wb2026/...`, same filenames).

| Kind | Label on site | URL pattern | Type | Count per grade (K / 1 / 2) | Confirmed examples |
|---|---|---|---|---|---|
| Tutorial video | "Tutorial Video" | `/vaplayer/{GG}_{LLL}` (GG = 00,01,02; LLL zero-padded 3 digits) | in-page player; mp4 `cdn.tangmath.com/videos/{GG}_{LLL}.mp4?x=<expiry>&s=<signature>` (signed, expiring; player read only, not played) | 135 / 135 / 135 (one per lesson) | `/vaplayer/00_001`, `/vaplayer/01_041`, `/vaplayer/02_135` [seen in DOM; 01_041 opened] |
| Modeled lesson video | "Modeled Lesson" (badge co_present) | `/vaplayer/{GG}_{LLL}m` | in-page player | 29 / 33 / 34 | `/vaplayer/00_005m`, `/vaplayer/00_012m`, `/vaplayer/01_041m` |
| Online teaching tool | "Teach C" "Teach P" "Teach A", numbered variants "Teach C 1".. | `/tool?mode=teach&grade={G}&lesson={LLL}&teach=teach-{c\|p\|a}[1-3]` | in-page tool | C: 154 / 172 / 148; P: 55 / 52 / 71; A: 49 / 52 / 73 (258 / 276 / 292 buttons) | `.../tool?mode=teach&grade=0&lesson=025&teach=teach-c1`, `...grade=1&lesson=041&teach=teach-c`, `...grade=1&lesson=102&teach=teach-c1` [all opened] |
| Lesson preview (student task) | eye icon "remove_red_eye" | `/tool?preview_task_version={id}` (id NOT predictable, e.g. 29410, 17825) | in-page page: description, 1 Learn, 2 Practice, 3 Play, 4 Apply | 135 / 135 / 135 | K1 29410, G1 L41 17825 [opened] |
| Game | game name (about 35 / 43 / 52 distinct) | `/tool?preview_task_version={id}` (id unpredictable, e.g. 17205, 17181) | in-page game with Practice / Timed mode and Start | 135 / 135 / 136 | Monster Match K1 17205; Break the Ice 17181 [opened] |
| Prerequisite chip | "K-12", "1-40" | javascript only (no URL) | in-page jump | 207 / 262 / 242 | K-2 shows "K-1" |
| Unit PDF: workbook | "Student Workbook" / "(Key)" | `{CDN}/wb2026/g{G}u{UU}.pdf` / `...a.pdf` | PDF (file) | 12 / 12 / 12 units | `g0u01.pdf`, `g0u01a.pdf` (UU = 01-12) |
| Unit PDF: Problems of the Day | "Problems of the Day" / "(Key)" | `.../g{G}u{UU}pod.pdf` / `poda.pdf` | PDF | 12 each | `g0u01pod.pdf`, `g0u01poda.pdf` |
| Unit PDF: Brain Builders | "Brain Builders" / "(Key)" | `.../g{G}u{UU}bb.pdf` / `bba.pdf` | PDF | 12 each | `g0u01bb.pdf`, `g0u01bba.pdf` |
| Unit PDF: Assessment 1-3 | "Assessment 1".. / "(Key)" | `.../g{G}u{UU}a{1-3}.pdf` / `a{1-3}a.pdf` | PDF | 36 files (12 units x 3 x 2 incl. keys) | `g0u01a1.pdf`, `g0u01a3a.pdf` |
| Quarter / half assessment & spiral review | "Grade K Blank Copy", "Answer Key" | `.../g{G}u{range}a3.pdf`, key `a3a.pdf` (given in the brief; not re-confirmed here) | PDF | 6 periods x 2 per grade | [inferred from brief] |
| Readiness diagnostics | "Blank Copy" / "Answer Key", Versions A and B | `{CDN}/wb2026/{10161..10165,10154}Assessment{1\|2}[a].pdf` | PDF | Grades K..6 each A+B | `10161Assessment1.pdf`, `10161Assessment1a.pdf`, `10162Assessment2.pdf` [seen] |
| Weekly puzzle packs | "Grade K", "key" etc | `{CDN}/2026puzzlepacks/{NN}{tt\|ww}{pack}{grade}[a].pdf` | PDF | week rows 1-17; 4 packs per week (3 Tangy Tuesday + 1 Wordy Wednesday), grades K-5 (+M for Wordy Wednesday) | `01tt10.pdf` (week prefix 01 here), `01tt21a.pdf`, `01ww12.pdf` (week/prefix scheme [inferred]; week 17 is locked until the next Tue/Wed) |
| Lesson preview image | (thumbnail) | `https://d2b7eicau8w16x.cloudfront.net/imgs/previews2026/g{G}l{LLL}.png` | PNG | 135 per grade [inferred] | `g0l001.png` [seen in DOM] |
| Deep link | n/a | `lessons?sel={G}l{LLL}` | in-page | n/a | `lessons?sel=2l036` .. `2l044` [seen] |

**Is the pattern regular enough to predict all 135 lessons?** Partly. [seen]

- Predictable: tutorial video `/vaplayer/GG_LLL` (135/135), modeled video `...m` (only on a subset, flag needed), teach buttons `/tool?mode=teach&grade=G&lesson=LLL&teach=teach-X[n]` (the number and letters of buttons per lesson vary, so you need the lesson table), unit PDFs (fully regular).
- NOT predictable: preview and game `preview_task_version` ids (random task ids). For those the DOM must be read per lesson (this survey saved them for K, 1 and 2 in the working session but they are not in this file).
- Three confirmed examples per pattern are in the table above.

Quirk: G2 lesson 50 has a stray chip "2-44.2" (data quirk), and G2 lessons 50-52 are titled "Comparison ..." with no prefix.

## 5. Library

No "Library" resource was found. The "Lessons / Library" banner is one heading with no link; `find` for "library" returned only the Video Library and the eBook library. The closest match is the **Video Library** `/videos` [seen]:

- 421 videos. Filters: Categories "Getting Started", "Teacher PD", "Lessons"; Grades All, K, 1, 2, 3, 4, 5, 6+; Search; "Saved Videos" (account feature, not touched).
- Organised newest first. Getting Started: Site Demo (34 min) plus Tutorial Ch. 1-6 (Finding and Teaching a Lesson; Assessments and Readiness; My Documents; Intervention and Fact Packs; Activities and Support; Students, Assigning and Reports; 2-3 min each).
- Teacher PD recordings (K-12 grade bands, many 1-2 hours, years 2020-2025), e.g. "Manipulatives & Models", "Place Value & Number Sense", "Intro to Visual Models for K-8 Math", "2023 - Ten Frames & Base 10 Thinking", "2023 - Number Bonds & Part-Total Thinking".
- Student lesson recordings "Lessons": live lessons by Greg Tang taught per week and grade (about 320 titles), e.g. "2024-25 Make 10 Shift Left - Ten Frames" (G1, 36 min, 3/11/2025), "2022-23 W13 - Shift 1 Strategy" (K), "2022-23 W14 - Shifting 10: Base 10 Blocks & Discs" (G1), "2022-23 W20 - Subitize 11 to 20 - Vertical Ten Frames" (K), "2022-23 W18 - Teen Numbers" (K), "2021-22 - Introducing Teen Numbers" (K).
- URL pattern `/videos?v=<10 hex chars>` (not predictable). Not played.
- Also see "Intervention" (`/intervention/NNNNN`): 70+ modules in groups Numbers and Place Value, Whole Number Operations, Word Problems, Fractions and Decimals (counts per module shown, e.g. Counting to 10 = 11 lessons, Add to 10 = 6, Add to 20: Make 10 Strategy = 8, Pre-K Curriculum = 70). Module pages not opened.

## 6. Online tools and puzzles

### 6a. How the tool shell works [seen]

All tools load in one page shell `/tool`:

- Teach tools: `/tool?mode=teach&grade={G}&lesson={LLL}&teach=teach-{c|p|a}[n]`. Title "Teach & Learn". Top bar: a stage dropdown (e.g. "Lesson 1-41: Concrete", "Lesson 1-42: Pictorial", with sibling options "Concrete 1/2/3", "Abstract"), then Customize, Worksheets, Zoom In, Zoom Out, a blue "New Problem" button, and back-arrow / forward-arrow buttons. In teach mode the forward arrow steps through a scripted teacher animation (reveal, highlight, move counters). New Problem makes a fresh random problem. Page text exposes the hidden answers (this was visible to a DOM read: e.g. "= 14", "Add how many to make 10? 2").
- Digitools: `/tool?mode=normal&tool={Name}`; dropdowns "mode" (Normal/Teach), "tool" (the whole tool list), "lesson" (all lessons including Pre-K), then C / P / A radio buttons with option dropdowns, and a state URL (`&cpa=c&selects=0,0,0,0,0,0,0,0`).
- C/P/A = Concrete, Pictorial, Abstract stages. A "Teach P" file for the same lesson shows the next-stage model (number bond), "Teach A" is equation only.

### 6b. Opened and described (all [seen])

**1. Count Quantify Subitize (digitool)** `https://tangmath.com/tool?mode=normal&tool=Count_Quantify_Subitize`
- Controls: C radio + range dropdown (1-5, 6-10, 1-10, 10-20, 20-50, 50-100, 100-120, 10x, 20-100), model dropdown (Ten Frames: Circles / Emojis / Shapes / Solids / Coins, Array: Emojis, Scattered: Emojis, Rods, Flats, Disks), task dropdown (Trace, Identify, Total, Make X, Total & Make X), timing dropdown (Static, Subitize: 3 sec, 2 sec, 1 sec, 1/2 sec); P radio with a second set; A radio with count-up/down dropdowns ("Count Up: A", "Count Down: B", "Random: C") and step sizes (1: 0-20 to 100: 0-1,000).
- C screen: five-frame (a single row of 5 cells, 120px cells, filled left to right) with two blue circles, prompt "Count then trace." and a dotted numeral 2 to trace below. P screen: five-frame with 3 circles and 1 rectangle, prompts "How many circles?" and "How many rectangles?" with blanks.
- Other digitools list (names [seen] on `/digitools`; not opened): Trace, Count & Skip Count, Count & Order, Zero, Patterns, Even or Odd, Numbers on a Number Line, Compare within 5, Compare within 20, Compare within 20 More & Fewer, Compare Numbers, Additive Comparison, Multiplicative Comparison, Make Arrays, Common Multiples, Factors & Multiples, Factors & Prime Numbers, Number Patterns, Match, Place Value within 100, Place Value within 10,000,000, Place Value Decimals, Shifting, Place Value Animation, Place Value Compare, Place Value Exponents, Shift 1, Unitize, Flats Rods Squares, Rename Numbers, Rounding, Measure Compare Order, Gaps Overlaps & Inverse, Time, Elapsed Time, Money USA, Picture Graphs, Scaled Graphs, Line Plots, Mean Median Mode Range, Estimate Length, Perimeter, Area, Composite Perimeter & Area, Volume, Composite Volume, Converting Units of Measure, Proportional Reasoning, Weight & Mass, Liquid Volume, Sort Objects, Relative Position, Compare Measurable Attributes, Perimeter Basic, Partition Shapes, Classify & Compare Shapes, Lines & Angles, Coordinate Planes, Add & Subtract within 10 (and :Bonus), Balanced Equations, Add & Subtract within 20 Subitize, Doubles, Add & Subtract on a Number Line, Add 3 or 4 Numbers, Add & Subtract Multiples of 10, Add & Subtract Make 10 or Less, Add & Subtract within 1000, Repeated Addition, Multiply & Divide (several), Order of Operations, Interpret Expressions, plus ~30 fraction/decimal tools (Fraction Rods, Identify Fractions, Fractions on a Number Line, Match Fractions, Fraction Equivalence, Compare/Order Fractions, ...). Four manipulatives at `/rodtraining?param=cubes|rods|blocks|discs`.

**2. Quick-look / flash tool: K lesson 25 "Subitize to 5 Part I", Teach C 1** `/tool?mode=teach&grade=0&lesson=025&teach=teach-c1` (also C 2)
- Stages in the stage dropdown: Concrete 1, Concrete 2.
- Screen: a grey banner "Get ready to subitize!", then below it "How many? ____". Forward arrow: banner disappears and a **five-frame (one row, 5 columns)** appears empty, then counters (an emoji, a rhinoceros here, 3 of them) show left to right in the first three cells, faded. Right after the first forward click the frame is flashed and hidden (the flash is brief; the screenshot caught it empty); a further click shows the answer layout. Answer "3" is in the page text but displayed only after reveal.
- Only the row layout of five cells was observed, with the counters filling from the leftmost cell.

**3. Teen numbers: G1 lesson 31 "Subitize Teen Numbers using Ten Frames", Teach C 1** `/tool?mode=teach&grade=1&lesson=031&teach=teach-c1` (C 2, C 3 exist)
- Two ten frames **stacked one above the other** (each frame 2 rows x 5 columns of large grey cells, wide). Counters are emoji (14 leopards). **The top frame fills first** (row 1 left to right then row 2), then the second frame (4 in its top row, left to right).
- After the flash/reveal the screen shows two prompts: "How many? ___" and "How many more make 20? ___" (answers 14 and 6 in the hidden text).

**4. Two-ten-frame make-ten tool: G1 lesson 41 "Add using the Make 10 with Left Strategy using Ten Frames", Teach C** `/tool?mode=teach&grade=1&lesson=041&teach=teach-c` (stage "Lesson 1-41: Concrete")
- Title line: "Use the **Make 10 with Left** strategy." Equation "8+6=___" (large, centred). Two ten frames **side by side**, each 2 rows x 5 columns; the left frame has 8 blue counters (top row of 5, then 3 on the bottom row, filling left to right then down); the right frame has 6 pink counters (5 on top, 1 on bottom).
- Below: "Add how many to make 10? ___" and "Add how many more? ___".
- Forward arrow scripted steps (observed): (1) two dashed empty circles appear in the left frame's two empty cells, and the first blank is highlighted orange; (2) the 2 is written in the blank; (3) the two counters of the right frame furthest along (the fifth top cell and the bottom cell) get thick outlines; (4) they move to the left frame (turn pink there, striped "moved" ghost marks stay in the right frame), left frame now 10; (5) the remaining four right counters are outlined and the second blank is highlighted; (6) the 4 and finally 8 + 6 = 14 (displayed answer "14" and the line "10 + 4" come later; hidden text shows the equation resolves to 14). The preview page for this lesson (id 17825) shows the end state: 8+6=14 underlined, left frame full, right frame with 4 pink and two ghost cells.
- Teach P (lesson 42, Pictorial) `/tool?mode=teach&grade=1&lesson=042&teach=teach-p`: "Use the Make 10 with Left strategy." "7+4=___", beneath the 4 a **number-bond house shape** (a roof/inverted V whose apex touches the addend 4, **total above, two parts in boxes below**: left box 3, right box 1, revealed left then right, each with an orange highlight as it appears). Hidden text shows the equations "7 + 3 = 10" and "10 + 1 = 11". Teach A is the equation stage (same lesson group; not opened).
- There is no "Shift" button here; the make-ten move is "Make 10 with Left" (shift left), as in the fidelity record.

**5. Shift 10 / tens and ones: G1 lesson 102 "Shift 10 with Base 10 Discs", Teach C 1** `/tool?mode=teach&grade=1&lesson=102&teach=teach-c1` (C 2 also)
- Title "Start with expanded form. Shift 10." Big number "63" with a **number-bond roof** under it (total on top, two part frames below). Two **vertical ten frames** (each 2 columns x 5 rows): left part holds the tens as pink discs labelled "10" (6 tens: 5 fill the **right column top to bottom, the sixth in the bottom-left cell**), right part holds the ones as blue discs labelled "1" (3 ones in the right column's lower three cells, filling from the bottom). Below, two pairs of blank lines. Forward steps first fill "60" and "3" (expanded form) into the lower blanks, with the sixth ten highlighted; later steps (not all opened) shift one ten to ones, with hidden text "60 + 13" and "50 + 13" and a cross-out mark.
- Fill order inconsistency [seen]: in this tool tens fill the right column first from the top; in G1 lesson 95 (below) the ones frame fills left column first from the top. Check each tool before copying.

**6. Tens and ones within 100: G1 lesson 95 "Expanded Form to 100 with Ten Frames", Teach C** `/tool?mode=teach&grade=1&lesson=095&teach=teach-c`
- Big number "76" at top. Below, **full vertical ten frames (2 columns x 5 rows, pink discs)**, seven of them: five in the first row, two in the next row, then an eighth frame with six blue discs (the ones: five in the left column and one at the bottom of the right column). Hidden text shows the reveal sequence: "70 6" (expanded form), "7 6 / tens ones", and "7 ten 6 number nickname" (the "number nickname" reading).

**7. Break the Ice (game) preview, G1 lesson 41 and G2 lesson 6** `/tool?preview_task_version=17181`
- Title "Break the Ice (1-41, 2-6)" with a star count and a Back link. Start screen "Ready?" with instruction line "Split the ice to make 10, then add the rest!" and a picture of two blocks of ice (a 2 x 5 grid and a second smaller block), Mode toggle "Practice / Timed", green "Start!" button. Caption "Make 10 left - Add to 20". The Start button was not pressed (progress/stars are tied to the account).

**8. Lesson preview page (student task), G1 lesson 41** `/tool?preview_task_version=17825`
- Shows a classroom-board picture of the finished concrete model, then a numbered flow: "1. Learn" (play-circle icon and the lesson description), "2. Practice" (four blank equation rows "__ + __ = __" and a link "Practice problems"), "3. Play" (the game, here Break the Ice), "4. Apply" (a link "Problem of the Day"). Each step has a star marker.
- Lesson description shown here (summarised): move 2 counters from the right ten frame to the left to make 10, the 6 splits into 2 and 4, 8 + 2 = 10 and 10 + 4 = 14.

**9. Ten Frame Mania (legacy game)** `/tenframemania?legacy`
- Title screen "Ten Frame Mania", buttons LEARN and PLAY; copyright "Creative Smarts Inc. 2015". Learn screen: "Show every number on the ten frame before a ball makes it through the maze." with a blue spiral maze and a tutorial panel holding a two-row, five-column ten frame (empty, with a lock icon). Play not started.

### 6c. Tools and puzzles NOT opened (names and routes only, all [seen] in the DOM)

- Legacy games `/games` ("Legacy Games" list): `/tenframemania?legacy` (opened), `/numtanga?legacy`, `/mathlimbo?legacy`, `/kakooma?legacy`, `/howmany?legacy`, `/coinbubble?legacy`, `/minusmania?legacy`, `/satisfraction?legacy`, `/funnynumbers?legacy`, `/stdalgorithms?legacy`, `/breakapart?legacy`, `/missing?legacy`, `/placevalue?legacy`, `/expresso?legacy`, `/numskill?legacy`.
- "Puzzle Games" cards (open a variation modal): Expresso, Kakooma, Match Matrix, Math Limbo, Number Buddies, Numskill, NumTanga, Place Value Hero (id `placevaluepalooza`), Ten Frame Mania.
- From the brief's list: Maze (probably = Ten Frame Mania's maze, [inferred]), Numtanga, How Many, Kakooma, Expresso, Break Apart exist as legacy games above. Count & Connect, Teeter Tots, Digicross, More Or Less, Give Away and Word Problem Match were not found by those names in the games list or DOM (they may be Tangy Tuesday PDF puzzle types; not verifiable without opening PDFs).
- "Brain Freeze" newest fluency game `/games/play/93` (not opened).
- Lesson-linked games by name (distinct, count in this grade): K 35 names, G1 43, G2 52. Highlights relevant to our model: Subitize Speedway!, Subitize Slider, Bee Smart!, Leap Frog!, Number Bond Combos!, Color Combos!, Bunny Bandit, Flower Power, Something's Fishy! (K 56, 74 Shift 1), Keep On Truckin! (combinations of 10), Feed the Bear, Big Top Balancing Act, Break the Ice, Make 10 Right!, Make 10s Machine, Make 20 Machine, Meltdown! (subtract make 10), Shift 10 Machine, Treasure Shift!, Treasure Shift & Subtract, Treasure Hunt, Crack the Code, Hockey Shootout, Base 10 Blocks!, Base 10 Discs!, Digit Widget, Polar Path, Spin & Graph, Graph Detective, Worm Wrangler, On-Time Express!, Find Fido (several), Midway Math, Fair Share family, Fraction Fairway, Disc Golf Number Lines. Each is reachable by the game link of its lesson and has an id in `preview_task_version`.
- Fact Packs (16): Add Within 10, Add Make 10, Subtract Within 10, Subtract Make 10, Add and Subtract 10, Add and Subtract 10s, Multiply 2x-9x, Multiply Within 100, Divide Within 100. `/factpacks?id=addwithin10`, `addwithin20`, `subtractwithin10`, `subtractwithin20`, `addsubtract10`, `addsubtract10s`, `multiply2x`...`multiply9x`, `multiplywithin100`, `dividewithin100`. Each pack has 10 abstract problems; a missed problem is moved to the end ("Smart Recycling"); progress is saved. Not opened (answers would write to the account).

## 7. Other material

- **Standards alignment** [seen]: the "Standards Alignment" panel (collapsed in the lessons page) lists each grade standard (e.g. `2.OA.1`, with full text) and the lesson links that address it (`2-36, 2-37 ... 3-5, 3-6 ...`, linking to `lessons?sel=2l036`). It includes lessons from the adjacent grades. Each lesson row also carries a short `data-standards` code and a hidden list of many state-standard codes (Common Core, state codes such as CC.2.3.K.A.2, K.6C Texas, etc.).
- **Grade descriptions**: a paragraph for each grade at the top of the curriculum list (K paragraph read).
- **Lesson descriptions**: each lesson panel has a teaching-notes paragraph (e.g. G1 L41 text above). Present for all 405 lessons; not copied here.
- **Readiness diagnostics** `/readiness` [seen]: Grades K to 6 "Readiness" plus Grade K to 5 "Summative", Versions A and B, blank and key PDFs; each listed with the "Source Lesson / Domain / Backfill Lessons" table (e.g. Grade K: question 1 "Count Forward to 10 K-65" maps backfill lessons K-20, K-22, K-63, K-64, K-65). This is a mapping from assessed skill to lessons.
- **Curriculum overview** `/curriculum`: theory notes (CPA model, "CP and PA stages", growth mindset, "fluency with purpose") and three programmes: K-5, Summer (4 weeks), Pre-K (70-lesson Pre-K curriculum, see Intervention list "Pre-K Curriculum 70 Lessons").
- **Video library**: 421 videos (section 5), including PD sessions on ten frames, number bonds, Shift 10.
- **Challenges** and **Tournament**: seasonal contests with certificates (dates listed above).
- **eBooks**: six Greg Tang books.
- **My Documents**: custom worksheet builder, limit 100 documents; not opened.
- **Pacing guide / scope and sequence chart / parent letters / manipulative printables**: none found as separate pages or files in the places opened. The scope and sequence is effectively the lessons list plus the Standards Alignment panel. File sizes are not displayed anywhere that was read.

## 8. Not opened / unknown

- `/membership`, `/family*`, `/mysettings`, `/user/logout`, store, billing pages: account pages.
- `/tournament`, `/groups`, `/pd`, `/familymathnight`, `/contact`, `/privacy`, `/terms`, `/billing-policy`, `/accessibility`, external sites.
- `/assessments` (My Documents) creation flow; `/intervention/NNNNN` module pages; `/games/play/N` pages; game Start/Play buttons; Fact Pack runs; saved videos; video playback (only the player shell was read, mp4 URL is signed and expiring).
- Quarterly Assessment / Spiral Review PDFs and all PDFs: not opened, URLs only. Quarterly pattern taken from the brief [inferred].
- Digitools other than Count Quantify Subitize; legacy games other than Ten Frame Mania; puzzles named Count & Connect, Teeter Tots, Digicross, More Or Less, Give Away, Word Problem Match were not found by name.
- Teach tools: only the six listed above were opened (K25 C1, G1 L31 C1, L41 C, L42 P, L95 C, L102 C1); Teach A screens, "Customize", "Worksheets" and the stage dropdowns were not opened. Step sequences for L41 and L42 were stepped through to about step 5; later steps not seen.
- Library: not found as a separate section (section 5).
- Units 2, 7, 9 (K), 1, 4, 5, 10 (G1), 1, 3, 8 (G2) were not "expanded" by clicking; their contents were read from the DOM for all 12 units of each grade instead (accordions are rendered hidden).
