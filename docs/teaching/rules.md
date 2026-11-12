# Teaching rules

The rule book for how every game and every agent talks to a child and teaches. It follows [ADR 0010](../adr/0010-his-teaching-is-the-reference.md): Greg Tang's teaching is the reference. The owner asked for his wording and his recommendations, made into rules, so the games stay consistent.

This page takes his words and his teaching moves. It does not take his named puzzles, worksheet layouts or branding ([ADR 0005](../adr/0005-original-games-no-greg-tang-recreation.md)); worksheets are cited by file and page only, and nothing here may be copied into `src/` or `public/`. His name stays out of the product.

## How to read the tables

Each rule has a number (R1, R2 ...). Other docs and tests cite the number.

**Sources.** All of `reference/greg-tang/` was read in full: the five transcripts, and every page of the nine worksheet PDFs. The captions are automatic and garble some words ("hole" is whole, "number bun" is number bond, "unix" is unifix).

| Code | File |
| --- | --- |
| DT | `transcripts/Downingtown_Parent_K-2_Workshop_transcript.md` |
| BW | `transcripts/Parent_Workshop_K-1_Bethlehem_transcript.md` |
| KE | `transcripts/K-1_Essentials_PM_transcript.md` |
| PD | `transcripts/PD_K-2_Intervention_and_Enrichment_AM_transcript.md` |
| SC | `transcripts/PD_Manipulatives_and_Models_Short_Clip_transcript.md` |
| K 02tt10 p.6 | `kindergarten-worksheets/02tt10.pdf`, page 6 (same form for the other worksheets, `grade-1-worksheets/` as G1) |
| OG | `online-games/`, one game screenshot, cited by its file name |

Each source cell gives the file code and a short phrase to find the place. The phrases are locators, not quotes to reuse.

The twelve screenshots in `online-games/` are cited in section 9 only. Each image was opened and looked at in full (the README label "full text read" is used for them in the same sense: the whole source was seen). A screenshot is one still picture of a moving game, so almost every rule there is **shown once** or **inferred**, and nothing in section 9 says how he explains it in words.

**Labels.** The label is the README label ([README](README.md)): every source here is **full text read**, and a rule that no source supports is **judgement**. A second word says how clear he is:

| Word | Meaning |
| --- | --- |
| plain | He says it directly, as a recommendation or a rule. |
| shown once | One demonstration, screen or worksheet page. He does not state it as a rule. |
| inferred | It follows from several of his examples. He does not state it. |
| garbled | The captions are too broken to be sure of the detail. |
| judgement | The material is silent. The rule is ours and is tuned by observing children. |

Where a cell says "plain; judgement on X", the rule is his and the detail X is ours.

---

## 1. Words to say and words to avoid

His phrases for the child are given as short phrases. Use them as written, or very close.

| # | Idea | Say | Avoid | Source | Label |
| --- | --- | --- | --- | --- | --- |
| R1 | Asking how many | "How many?" or "How many do you see?", then "How many more make 10?" The aim is both questions. Asking only "how many" is fine at the start. | Stopping at the total for good. | PD "should be getting to both"; BW "how many more makes 10" | plain |
| R2 | What completes a ten | "What goes with 8?" or "What goes with 7 to make 10?" or "How many more make 10?" | "8 needs how many", "8 and what make 10", "8 plus what equals 10". | BW "what goes with eight"; PD "goes with seven to make 10", screen prompt "add how many to make 10" | plain; the avoid list is judgement for "needs how many" (not his words) and plain for "plus what equals" (R8) |
| R3 | The next ten | "What do you hope I add?" before the second number shows. "How many more makes the next 10?" | Saying the next ten as a bare target with no question. | BW "what do you hope I put up"; PD "how many more makes the next" | plain |
| R4 | The make-ten cue | "Think 10." | | BW "think 10" | plain |
| R5 | Teens | "A 10 and a 5 is called 15." Ask "What's a 10 and a 5 called?" or "What number is that?" | Counting up "10, 11, 12". Naming a teen as "10 and 5 make 15". | DT "10 and two is called 12"; BW; PD "called 15"; DT "what number is that" | plain; the avoid on "make" is judgement |
| R6 | Parts and totals | "part", "part", "total", "number bond" | "fact family" (the glossary avoids it; he does not use it). | KE "part, part, total"; SC "number bond"; PD "number bond" | plain |
| R7 | "Whole" | Say "total". He says "I call it the total". Never mix total and whole inside one game. | "whole" as the name of the sum. | KE "you can call it the whole"; DT, SC, PD say "part, part, whole" in places | plain that he uses both; total only is an owner decision, 2026-11-11 |
| R8 | A missing part | "The total is 6. One part is 5. What's the other part?" | "5 plus what equals 6", "5 and what make 6", "How many and 5 make 6". | KE "instead of five plus what equals six", "doesn't that feel better" | plain |
| R9 | Make-ten moves | "break apart", "Where will you get the 2?", "Break the 6 into 2 and 4", "That makes a 10", "Where's the 10? Circle it." | | BW "what did we break the four into", "where are you gonna get"; SC "break apart the nine"; PD "where's the 10" | plain |
| R10 | The two steps | Say them in order: "8 plus 2 is 10. Then 10 plus 4 is 14." He gives the steps no names; give none. | Inventing a name for the steps. | BW "add eight plus two first"; PD "did you do the next thing" | plain on the order; silent on names |
| R11 | Taking away | "take away", "How many are left?", "How much is left?" | | DT "take away five", "how many is left"; BW "tell me how much is left" | plain |
| R12 | Subtraction method names | Call taking the ones to reach 10 "the make 10 strategy". Give the other two ways no name. | Naming the other ways. | BW "review the make 10 strategy for subtraction" | plain; "no name for the others" is inferred |
| R13 | Subtraction as parts | "What's the total? What's one part? What's the other part?" | | DT "see the 12 altogether", "what's the other part" | plain |
| R14 | Equal groups | "two groups of four", "four groups of two", "one group of eight", "eight groups of one". | "4 and 4" or "4 plus 4" when you mean equal groups. "times". | DT "two groups of four", "four and four sounds like addition"; BW | plain |
| R15 | Comparing | "more", "fewer", "how many more", "how many fewer". "extra" when matching one to one. Say "fewer" on purpose: children say only "more". | "less" for things you can count. | KE "nobody uses the word fewer"; K 02ww10 p.5 "extra"; G1 02ww11 p.5 | plain on more and fewer; shown once on "extra" |
| R16 | Position | "top row", "bottom row", "the five frame on top". | "left", "right" for rows, frames or counters. | SC "top, bottom, left right"; PD "top and bottom" | plain |
| R17 | Show me | "Show me." "Show me with your fingers." "Show me the number bond." The child shows; the child need not speak. | Asking for a spoken explanation as the only way to answer. | BW "show me with your fingers"; PD "show me, don't tell me"; SC | plain; the on-screen version is shown once, in his Ten Frame Mania tutorial: touching cells of an empty ten frame (R163, OG `ten-frame-mania-tutorial.png`); placing a group and drawing are judgement |
| R18 | How do you know | "How do you know?" and "How do you know without counting?" | Accepting a guess. | KE "I never accept a guess"; DT "without counting" | plain |
| R19 | Shifting a ten | "shift a ten". "43 is 40 and 3. Shift a ten: 30 and 13." | | DT "shifting a 10 is what makes a kid good at regrouping" | plain |
| R20 | The equals sign | Early on, "makes" is fine. When the total-first forms start, say "is the same as". | | PD "it doesn't mean makes ... same value" | plain |
| R21 | Practice words | "quick" for a flash. "practice", "get faster as you get better". | "hurry", "race", "beat the clock", "too slow". | KE "fluency, then automaticity"; PD "drill ... not a dirty word"; DT "Quick, how many is left" | plain for his words; the avoid list is judgement |
| R22 | Checking words | "Were you right?" "Check your thinking." | "Wrong!" as the whole message. | PD "were you right", "whose job is it to check your thinking" | plain; the avoid is judgement |
| R23 | Picturing | "Picture 15 frogs." "Close your eyes." "Show me in your mind." | | KE "can everybody picture 13 snails"; BW "picture 15 frogs"; PD "show me in your mind" | plain |

### Spoken lines that broke these rules

The spoken lines that broke these rules were brought into line on 2026-11-11 (fidelity round 1), and `src/games/spoken.test.ts` now holds every line to this section.

---

## 2. Models and their order

| # | Rule | Source | Label |
| --- | --- | --- | --- |
| R24 | Teach in the order concrete, then pictorial, then abstract. Never start at the equation. | BW "concrete, pictorial, abstract"; DT "as real as possible first"; PD | plain |
| R25 | The pictorial step is the number bond, not a drawing of the objects. | PD "number bond for our P", "pictorial is a more abstract representation" | plain |
| R26 | Concrete is the frame and counters (real or on screen). Pictorial is the bond with its numbers. Abstract is the equation. | BW "this is called a concrete model", "here's the abstract equation"; PD | plain |
| R27 | There are five views of one idea: concrete, concrete with picture, picture, picture with equation, equation only. Move between them. | PD "five ... C to the CP to the P ... PA ... A" | plain |
| R28 | Show the views together: the bond and the equation of what the child is doing, beside the counters. | PD "doing it all at the same time" | plain |
| R29 | A child who struggles spends longer at concrete and picture. A strong child spends less. Both end at abstract. | BW "struggling kid would spend more time here" | plain |
| R30 | When a child is stuck, go down to the view they need, then come back up. | PD "go down to the ... abstraction they need" | plain |
| R31 | Move a child off the concrete model once they are secure. | DT "get them to stop using it" | plain |
| R32 | Real objects first: real cubes and ten frames on the desk, then the screen. | PD "start with real unifix cubes ... a hundred percent"; KE "real ones first" | plain; mapping to our off-screen prompt is judgement |
| R33 | Let the child build by hand several times before a tool fills the frame for them. | PD "build it a bunch of times by hand" | plain |
| R34 | A counter tool must let you move a group, treat it as one unit, and break it apart. Loose flat counters fail all three. | PD "manipulate, unitize, compose and decompose" | plain |
| R35 | Visualise, then check: ask the child to see it, then show the real picture. | PD "close your eyes ... then check" | plain |
| R36 | Predict, then do: ask what they will see before the move. | PD "we always predict then we do it"; "what are you going to see before I did it" | plain; whether it works at age 5 is open ([README](README.md)) |
| R37 | The end aim is the bond held in the mind, answered without the pictures. | PD "ultimately ... show me in your mind" | plain |

---

## 3. Pictures and notation

| # | Rule | Source | Label |
| --- | --- | --- | --- |
| R38 | A ten frame is two rows of five, laid horizontally. | SC "start with rows ... reading"; PD "horizontal"; DT "they go horizontal" | plain |
| R39 | Fill left to right, top row first. | SC "left to right like reading"; BW "how many in the top row" | plain |
| R40 | Anchor at 5, then 10: the top row of five is full before the bottom row starts, so the child need not count. | SC "we anchor it five"; KE "anchoring at five" | plain |
| R41 | A five frame is one row of five boxes. Say "the five frame on top" and "the five frame on the bottom". Within 5 his worksheets use both a one-row strip and the two-row frame. | SC "five frame on the bottom"; K 02tt10 p.6 (strip); K 02ww10 p.4 (two rows) | plain on the names; shown once on the forms; our choice of one form for 1 to 5 is judgement |
| R42 | On paper, counters in the frame are drawn as circles. | PD "faster to draw circles" | plain |
| R43 | No scattered counters. Counters sit in the frame or in structured groups. | SC "show nine ... I showed it the worst way"; PD | plain |
| R44 | Place, move and read counters in groups (five, ten), not ones. | SC "I don't want to be working in ones"; BW "think in groups" | plain |
| R45 | One colour for every ten, another for every one, the same in every game. | PD "same color for tens"; "red for tens, green for ones" | plain; our colours are judgement |
| R46 | Show a ten as one unit in one colour. Never a ten of mixed colours. | PD "multicolored 10 ... not unitizing" | plain |
| R47 | Show a teen as a ten and the ones apart, the ten in the tens colour. | BW "swap the colors ... expanded form"; PD "10 of something and two of something" | plain |
| R48 | To compare two quantities, keep both on screen at once. | BW "put another 10 frame out"; KE "eight and the nine up there at the same time" | plain |
| R49 | Before a group moves, highlight it, then move it as one group. On paper: cross off, draw it in the new place. | BW "highlighted those three ... pick them up" | shown once |
| R50 | After a make-ten move, circle the ten. | BW "circle the 10"; PD "circle it" | plain |
| R51 | In comparison pictures, match one to one with lines and circle the extras. | K 02ww10 p.5 | shown once |
| R52 | Draw the number bond with the total on top, the two parts below, each part joined to the total by a line. | K 02tt30 p.6; PD "that symbol", "stop drawing the circles" | shown once; the captions are garbled on the exact shape; ADR 0010 says "joined" |
| R53 | Draw each part smaller than the total. Never a total smaller than a part. | PD "parts are drawn smaller than the total" | plain |
| R54 | Use one bond symbol in all grades and all topics. | PD "I standardize on that symbol" | plain |
| R55 | While a child is learning the bond, label "part", "part", "total" on it. Show the unknown as a question mark. | KE "label things part, part, total"; "question mark is fine" | plain |
| R56 | Under an addition, write the bond of the second number (6 as 2 and 4), circle the ten, then write the equation. | BW "number bond part, part whole ... then equations"; PD "informally with a picture, then formally" | plain |
| R57 | Write equations horizontally. Line up digits by place even so. | PD "horizontally ... lining up the units" | plain |
| R58 | A make-ten addition is written as two steps in order: 8 + 2 = 10, then 10 + 4 = 14. | BW "eight plus two is 10 ... then the five" | plain |
| R59 | One bond has four main equations: part + part = total, the parts swapped, total minus part, total minus the other part. Eight with the total first. Show two or three, not all, and let the child choose. | KE "show me four equations ... eight" | plain |
| R60 | Total-first forms (15 = 10 + 5) come after the usual order is solid. | PD "once they're good at this way ... introduce this way" | plain; when is open |
| R61 | A teen's go-to bond is expanded form: 13 is 10 and 3. | PD "go-to number bond for 13, 10 and three" | plain |
| R62 | A frame can be read as equal groups both ways (2 groups of 4, 4 groups of 2). Show both directions early. | DT "horizontal and vertical from the very beginning" | plain |

Note: the earlier fidelity page said to omit the joining lines; it was corrected in round 1. ADR 0010 says the bond is drawn joined, and R52 follows the ADR.

---

## 4. Methods: which, how many, in what order

| # | Rule | Source | Label |
| --- | --- | --- | --- |
| **Seeing quantities** | | | |
| R63 | Lead with the ten frame. A child sees 8 as 5 and 3, or as a ten with 2 missing. Both are his. | BW "five and three ... two missing" | plain |
| R64 | A child sees up to 5 at a glance. Above 5 the frame supplies the anchor. | SC, PD "subitize five reliably" | plain |
| R65 | Practise seeing quantities often. It is his first tool. | PD "subitizing is the main one"; KE "every single day ... miraculous" | plain |
| **Bonds** | | | |
| R66 | Teach every way to make a number, not only the first the child finds. | SC "all the ways to make a nine" | plain |
| R67 | To find another split, move one counter (5 and 3 becomes 4 and 4). | DT "just move one and then see four and four" | plain |
| R68 | Expanded form first. A double is not the first bond. Easy "lazy" bonds come before odd ones. | PD "expanded form by a mile"; KE "maybe you don't pick a double" | plain |
| **Make-ten addition** | | | |
| R69 | Lead with: fill the ten of the first number, by breaking the second. 8 + 7: the 7 is 2 and 5. | BW "broke the seven into two and a five" | plain |
| R70 | Ask "What goes with the first number?" before the second is shown or broken. | BW "what goes with six" | plain |
| R71 | Ask what the child hopes to add before the second number shows. | BW "what do you hope I put up" | plain |
| R72 | The other direction (break the first number to fill the other ten) comes later. Always moving to the bigger number is a limit. | PD "kid always moves to the bigger number ... other direction" | plain that it comes later; garbled on exact placement. Our order (judgement, owner agreed 2026-11-11): second, after R69's way is secure |
| R73 | The five and five view (see the ten from the two top rows, no move) is also in his grade 1 set. It needs two bonds and more equations. He teaches it because it carries into two-digit sums. | PD "third strategy ... too lazy to move anything"; "extra number bond" | plain on why and on the place: PD calls it "the third strategy in my grade one curriculum"; garbled (uncertain reading) on its exact layout and equations. Our order of the other two ways before it (judgement, owner agreed 2026-11-11): after R72's way is secure |
| R74 | Add a strategy only when it is needed. Never add strategies for their own sake. | PD "never add strategies gratuitously" | plain |
| R75 | Within 100 use the same make-ten idea: 37 + 8 (8 is 3 and 5), 56 + 6 (4 and 2), 97 + 7 (3 and 4). Do not split into halves that miss the ten. | BW "37 plus", "56 plus", "97 plus seven" | plain |
| **Subtraction across 10** | | | |
| R76 | Lead with the make 10 strategy: take away the ones to reach 10, then take the rest from the ten. | BW "single most important subtraction strategy in first grade" | plain |
| R77 | The first piece taken is the ones digit of the start. 12 - 5: take 2, then 3. 15 - 6: take 5, then 1. 17 - 9: take 7, then 2. | DT 12 - 5; BW 15 - 6, 17 - 9 | inferred |
| R78 | Next: take the whole amount from the ten (the top row), then add back what is left over. | DT "take away the top row"; BW "take nine from the top" | plain; the order after R76 is inferred |
| R79 | Next: parts and total. "What's the other part?" | DT "think parts and the total" | plain; order inferred |
| R80 | Enrichment only: taking away equal groups (three groups of three), and take 10 then give 1 back. Do not lead with them. | PD "enrichment strategy ... not a go-to" | plain |
| R81 | Within 100 the same idea holds: 25 - 6, 52 - 5, 84 - 9, 103 - 8. | BW "25 minus six", "84 minus ... nine", "103 minus" | plain on the examples; placement in a grade is inferred |
| **How many methods** | | | |
| R82 | Less is more, but the right less. Lead with the key method, secure it, then add the next. | DT "less is more ... the right less" | plain |
| R83 | He shows adults three ways at once. He says most struggling children were overwhelmed by too many ways too soon. Teach one new way at a time, up to the three. | DT "overwhelmed"; BW "different way" | plain on the warning; "one new way at a time" is judgement |
| R84 | A method earns its place if it still works for bigger numbers and the other operation. | PD "a good strategy generalizes" | plain |
| **Shift a ten** | | | |
| R85 | Steps: break into tens and ones (43 is 40 and 3), then shift a ten (30 and 13). Within 50 first. | DT "shift within 50", "43 is really a 40 and a three" | plain; the range is shown once |
| R86 | To subtract when the ones are too few, a number has only two useful bonds: 73 is 70 and 3, or 60 and 13. The child picks. | DT "the only two number bonds" | plain |
| R87 | Shifting is his second most important tool, after seeing quantities. | PD "second most important tool" | plain |
| **Other** | | | |
| R88 | Fingers can show tens and ones: 42 is four tens and two. | BW "go four tens and two" | plain |
| R89 | Lay groundwork for equal groups from kindergarten, in words only. | DT, BW, PD "how am I going to get to equal groups" | plain |
| R90 | To compare: "Same? How are they different? How many more?" in that order. | KE "quantify the difference" | plain |

---

## 5. Sequence and grade placement

| # | Rule | Source | Label |
| --- | --- | --- | --- |
| **Kindergarten** | | | |
| R91 | Count forward and backward to 10, including "what comes before". Subtraction needs it. | KE "do a lot of counting backwards" | plain |
| R92 | Within 5 first, then within 10. | KE "tons of that within five ... then within 10" | plain |
| R93 | All the ways to make 10 are a kindergarten job. | SC "emphasis on knowing your tens in kindergarten" | plain |
| R94 | Teens are named without counting by the end of kindergarten. | DT, BW, PD "kindergarten standard" | plain |
| R95 | See quantities up to 100 at a glance, built gradually over the year. Teens at 1 and 0.5 seconds by the end. (Owner decision, 2026-11-11: kindergarten sees quantities to 100, as he places it. The cap in ADR 0001 widens when this is built.) | PD "subitize in K up to 100 ... gradually" | plain |
| R96 | Word problems stay within 10. The result is unknown first. | KE "kindergarten ... within 10", "result unknown in K" | plain |
| R97 | Start the words more, fewer and how many more. | SC "comparison key words ... K and one"; KE | plain |
| **Grade 1** | | | |
| R98 | Add within 20 with make ten. Subtract across 10. | KE "first grade are all within 20"; PD | plain |
| R99 | Add within 100 later in the year, with the next ten. | PD "add within a hundred in first grade"; BW | plain |
| R100 | Subtract within 100 is in his first grade workshop. Placement in a grade is not stated. | BW | inferred |
| R101 | Shifting a ten is a grade 1 skill. | PD "grade one skill"; DT "will see this this year" | plain |
| R102 | Word problems are within 20. Three addends within 20 are grade 1. | KE "three addends within 20" | plain |
| **Unknown positions and difficulty** | | | |
| R103 | Result unknown first (kindergarten). Change unknown next. Start unknown last, and optional in grade 1 (required in grade 2). | KE "result unknown in K ... start unknown second grade" | plain |
| R104 | The same order holds for equations: 7 - 2 = ? first, then 7 - ? = 5, then ? - 2 = 5. | KE "far easier for most kids than the other two" | plain |
| R105 | For bonds: two parts to the total first, then a part and the total to the other part. | K 02tt30 p.6; KE "result unknown easiest" | inferred |
| R106 | Make a problem harder by its type (where the unknown sits), not by bigger numbers. | KE "rigor means the problem type is harder" | plain |
| **Secure before** | | | |
| R107 | Teens before the second make-ten step. A child who counts "10, 11, 12" goes back to the kindergarten standard. | PD "go reteach the K standard" | plain |
| R108 | Breaking a number into two parts before make ten. If they cannot break apart a 7, it will not work. | BW "if they don't know how to break apart a seven" | plain |
| R109 | Make ten within 20 before make ten within 100. | BW "later in first grade ... 37 plus" | inferred |
| R110 | If a kindergarten skill is not secure, go back to it. | BW "everything we do in grade one builds on K" | plain |

---

## 6. Practice, pace and feedback

| # | Rule | Source | Label |
| --- | --- | --- | --- |
| **Counting** | | | |
| R111 | Counting is fine at the start, with small numbers, and fingers are fine if nothing better is there. | BW "counting is okay"; DT "perfectly fine at the beginning" | plain |
| R112 | Move from counting to groups as soon as the child is ready. | BW "count in kindergarten and then ... as soon as we're ready" | plain; "ready" has no measure (see Q4) |
| R113 | Stop counting by ones for teens, make ten and subtraction. Counting "10, 11, 12" for 10 and 2 means the kindergarten standard is not met. Counting down to subtract is a bad habit. | DT, BW, PD; BW "counting down" | plain |
| R114 | Counting on is shown in kindergarten bond work within 5. | K 02tt30 p.6 "count on to find the total" | shown once |
| **Display time** | | | |
| R115 | The teacher sets the display time. He gives no fixed value. | PD "the amount of time I want" | plain |
| R116 | Not half a second in September. One second and half a second, with teens, by the end of kindergarten. | PD "half a second with K in September? No" | plain |
| R117 | A first miss is allowed. Show it again, then let the picture stay for the child to check. | PD "don't have to get it right the first time ... third time it sits there" | garbled on the count of flashes |
| R118 | Our start of about 3 seconds is ours. He gives nothing above 1 second. | | judgement |
| **Pace** | | | |
| R119 | Never rush a learner. | KE "should they be rushed? Never" | plain |
| R120 | Speed comes later, as a result of fluency, then automaticity. Answers stay untimed (ADR 0010). | KE "get faster as you get better"; ADR 0010 | plain; untimed answers are the owner's rule |
| **Drills and volume** | | | |
| R121 | Drills are fine. Children who are good at a skill ask for more. Use them for what the child can already do with the model. | PD "drill ... not a dirty word"; "want to do more" | plain; the last sentence is inferred |
| R122 | A warm-up or cool-down drill: show the bond with fingers. Later in grade 1 and early grade 2. | PD "warmup or cool down drill" | plain |
| R123 | Give a lot of practice, and make it self-checking and fun. | KE "self-checking ... trick a six-year-old into wanting to do more" | plain |
| **Mistakes and checking** | | | |
| R124 | A wrong answer shows how the child is thinking. Do not label the child. | PD "I know what they're thinking" | plain |
| R125 | If many children miss a question, fix the question or the picture, not the child. | PD "I don't blame the kid" | inferred |
| R126 | When teaching toward multiple-choice tests in the upper grades, teach the right answer and also the number one wrong answer. | KE: "try to teach the right answers and also try to teach the number one wrong answer. I'm really big on that as we get up in the grades because … state testing … ACT and SAT … multiple choice"; KE word-problem demonstrations ("what's the number one wrong answer gonna be 20") | plain, but about test preparation in the upper grades; applying it to K-1 screens (help that fits the usual wrong answer) is our extension, researched first (issue #50) |
| R127 | Predict, do, then ask "Were you right?" The child checks their own thinking, not the teacher. | PD "whose job is it to check your thinking ... themselves" | plain |
| **Praise** | | | |
| R128 | Praise clever or creative thinking even when it will not generalise, then teach the one that does. Never "that's bad". | PD "make a big deal that that's really clever" | plain |
| R129 | The joy comes from being good at it. Make it as fun as you can; not every second needs to be joyful. | PD "joy comes from being good at things" | plain |
| **On screen** | | | |
| R130 | Keep the question plain. When the point is number, use circles, not shapes. He is against glossy pictures in intervention. | PD "pick circles"; "glossy photos ... marketing" | inferred. Narrowed 2026-11-12: his sentences are about what the counters look like (PD: "fancy intervention programs … enamored with fruit and … glossy photos"; "I don't want shapes … I pick circles", a range setting of his subitizing tool). PD also says "10 frames, emojis, okay, that's fun", and his own game stills put emoji in the frame (OG `math-limbo-2-nine.png`, `math-limbo-3-seven.webp`, `math-limbo-4-eight.png`; Q23). Nothing in the material is about a background or scenery behind a model |
| R131 | Highlight what is about to move so the eye goes to it. | BW "highlighted those three" | shown once |

---

## 7. What he warns against

| # | Do not | Source | Label |
| --- | --- | --- | --- |
| R132 | Let a child count by ones as the method after the start, or turn them into a counter. | DT, BW, PD "turning kids into counters" | plain |
| R133 | Use scattered counters or loose flip counters. | SC, PD "red and yellow ... worst counters" | plain |
| R134 | Go to abstract equations too soon. (A child will happily say 2 - 5 is 3, but will not eat 5 of 2 cookies.) | BW "two minus five"; DT | plain |
| R135 | Teach many ways and let the child pick. | PD "teach many strategies and let the kids pick" | plain |
| R136 | Teach a strategy that does not generalise: a double as the go-to bond, always moving to the bigger number, finger tricks that stop at one half. | PD | plain |
| R137 | Use a double as the first bond or first example. | PD "doubles ... a mistake"; KE | plain |
| R138 | Colour a ten in several colours. | PD | plain |
| R139 | Say "left" or "right" to a young child for rows or frames. | SC, PD | plain |
| R140 | Describe a missing part as "5 plus what equals 6". | KE | plain |
| R141 | Start with an unknown start or an unknown change. | KE | plain |
| R142 | Teach "more means add" and "fewer means subtract". Teach the key words, and make sense of them in the story. | KE "keywords are key ... not more means add" | plain |
| R143 | Accept a guess, or ask a 50-50 question and take the answer. | KE | plain |
| R144 | Rush a child while they learn. Time pressure on notation makes mistakes. | KE; BW "under time pressure" | plain |
| R145 | Stay at the concrete model. | BW, DT | plain |
| R146 | Make numbers harder when you mean to make the type harder. | KE | plain |
| R147 | Draw a total smaller than its parts. | PD | plain |
| R148 | Teach "when you see this sign, do that" rules in place of the picture. | KE "when you see this, do that ... impossible" | plain |
| R149 | Use the vertical column method in these games. Write horizontally; vertical comes in later grades. | DT, PD "horizontally" | plain |

---

## 8. Where the material is silent or unclear

These are open. Do not treat any answer as his rule.

| # | Question | What the material says |
| --- | --- | --- |
| Q1 | Are two ten frames stacked or side by side for a teen or a make-ten? | BW "take two from the bottom and move it up"; PD lesson titled "shift left"; G1 02tt11 p.4 stacks two frames; KE "two 10 frames" with no direction. |
| Q2 | What is his kindergarten sequence before make ten? | PD says there is a progression "starting in pre-K"; none is shown. |
| Q3 | What do his tool screens look like? | His four online games are shown, as twelve stills (section 9; Q17 to Q23): single pictures, so no motion, timing or speech. His lesson tools ("Shift left", the flash tool) are only narrated in the captions and not shown (Q24). |
| Q4 | When is a child "ready" to leave counting, or to move from concrete to picture? | No measure is given. He says only that strong children spend less time at concrete. |
| Q5 | Does the order of the addends matter, for example 4 + 9? | His examples put the bigger number first (8 + 7, 9 + 6, 37 + 8). |
| Q6 | In what order are the three make-ten ways taught? | PD says plainly that five and five is "the third strategy in my grade one curriculum", and earlier speaks of "two different make 10 strategies" (moving one to the nine, moving four to the six). Which of those two is first is a reading of garbled captions. Until his order is known we use: break the second number apart (his demonstrations), then the other direction, then five and five, each only when the one before is secure (R72, R73; judgement). |
| Q7 | After the make 10 strategy for subtraction, which way is second? | Not stated. R78 and R79 are inferred. |
| Q8 | How is the bond fading to the mind done? | "Ultimately show me in your mind"; no steps. |
| Q9 | Does predict-then-check work for a five-year-old? | His workshops are for adults. |
| Q10 | How many questions in a sitting, how much practice? | "Hundreds" is said; no number. |
| Q11 | What should the app say after a wrong answer, and how does it praise? | Only classroom remarks (R124 to R129). |
| Q12 | What is the exact bond shape, and is there a simpler hand-drawn form? | PD "stop drawing the circles" is garbled. |
| Q13 | How are 11 to 19 shown on one screen? | Frames, a ten and ones apart. No full screen is described. |
| Q14 | How are tens drawn within 100 (stick, frame, disc), and should a ten look bigger? | PD says discs of equal size after the first pictures; nothing about our screens. |
| Q15 | Which are the four easy word-problem types for kindergarten? | KE points to a chart with a K mark; the captions do not list them. |
| Q16 | What do he and his tools say for rewards, delayed checks, covers, voice? | Silent. These stay as designed (ADR 0010). |
| Q17 | In his bond game, what do Level 1 and Level 2 of each addition strategy ask? Is the menu order (Doubles, Make 10, Make 100, Partial Sums) a teaching order? What are the strategies for subtraction, multiplication and division? | OG `breakapart-2-addition-strategies.png` lists them with an empty choice under each level and no play screen for any but Doubles. The operation of that screen is known only from its file name. A menu order is not a stated order, so it does not change R68 or R137. |
| Q18 | In his subitizing game, what other modes exist, what is said to the child, how long does a picture show, and what are the grey bars at the top? | OG `math-limbo-1-subitize-start.png` shows one mode name only. The other three show a picture and the numerals together, so a still cannot show a flash. Some bars are missing and one is red (OG `math-limbo-2-nine.png`, `math-limbo-3-seven.webp`, `math-limbo-4-eight.png`); no caption says why. |
| Q19 | Why do some numerals vanish from the answer set in that game? | All ten are there in `math-limbo-2-nine.png`; 9 is gone in `math-limbo-3-seven.webp`; 1, 3, 7 and 9 are gone in `math-limbo-4-eight.png`. Whether they are used up, removed after a miss, or a limit is not shown. |
| Q20 | What exactly does the numerals-only game ask, and what do its colours mean? | OG `numskill-1-one-set.webp`, `numskill-2-three-sets.png`, `numskill-3-two-sets-filled.png` show no prompt. R161 is read from two filled sets. The tiles in the first screen allow more than one triple (1, 7, 8 and 2, 8, 10). A number changes colour from screen to screen (7 orange in the first, blue in the second; 2 green, then red), so a colour does not belong to a number. |
| Q21 | In his ten frame game, what is the number to show, what does the lock do, must cells be filled in order, what is the range of "every number"? | OG `ten-frame-mania-tutorial.png`: a red 4 on the maze (target or ball is not clear), a lock beside the frame, one finger on one cell. The tutorial's own line reads "Show every number on the ten frame before a ball makes it through the maze.", so the task is to show numbers on the frame; the finger is on the second cell of the top row, so the order of cells is not shown (a still). |
| Q22 | Is the bond drawn with the total on top, as R52 says? | His bond game's menu mark (OG `breakapart-1-modes.png`) has a total on top and two parts below, joined. The play screens (OG `breakapart-3-doubles-first-box.png`, `breakapart-4-doubles-total.png`) draw two lines meeting above two part boxes, and the total is the number in the equation, with no total box. R52 stays; the play form is recorded in R152. |
| Q23 | His games run a clock (R155, R164) and use pictures of animals and cars in the frame (R159). ADR 0010 says there is "no conflict" on time because he says never to rush; R42 and R130 say circles, not glossy pictures. How do these fit? | The screenshots show the facts; none says why. His workshop statements (R119, R144, R130) are unchanged. Answers stay untimed as the owner decided; the owner may want to look at this again. |
| Q24 | Are there screenshots of his "Shift left" lessons or of his quick-looks (flash) tool? | None in `reference/greg-tang/` (checked 2026-11-11 by file name, by text in the nine worksheet PDFs and the transcripts, and by reading all twelve screenshots). Q1 and Q3 stay open on those. The only subitizing screens are the picture-and-numeral game of R158 to R160. |

---

## 9. What his game screenshots show

Added from `online-games/`. These are screens of his games, not his teaching in words, so none is **plain**. They record what a picture shows. Where it breaks with an earlier rule, the earlier rule is not changed; the break is in the "not settled" table above (Q17 to Q24). His screens' look and text are not copied: only the short names of modes and strategies are given.

| # | Rule | Source | Label |
| --- | --- | --- | --- |
| **Bond game, four operations** | | | |
| R150 | One bond game has four modes: addition, subtraction, multiplication, division, in that order. | OG `breakapart-1-modes.png` | shown once |
| R151 | The addition strategies it offers are Doubles, Make 10, Make 100 and Partial Sums, each at Level 1 and Level 2. | OG `breakapart-2-addition-strategies.png` | shown once; that this is the addition screen is from the file name; what the levels differ in is not shown |
| R152 | The Doubles strategy, as played: the sum is written horizontally (8 + 9 = box), and under it the second number is broken into two boxes joined by two lines, named "Double" and "The rest". For 8 + 9 the double is 8 and the rest is 1, so the double equals the first number. | OG `breakapart-3-doubles-first-box.png`, `breakapart-4-doubles-total.png` | shown once; the bond sits under the second number as R56 says |
| R153 | The boxes are filled in order, one at a time, and only the box marked with a question mark can be filled. The double part is first. The total is last, after both parts are in. | OG `breakapart-1-modes.png` (the rule on the screen), `breakapart-3-doubles-first-box.png`, `breakapart-4-doubles-total.png` | shown once; that "the rest" is second is inferred |
| R154 | Each box is filled by picking one of four numerals. A wrong pick is not accepted and costs 5 seconds; a hint takes away one wrong numeral and costs 5 seconds. | OG `breakapart-1-modes.png` and `breakapart-2-addition-strategies.png` (the printed instructions: "Incorrect answers are not accepted and add a 5 second penalty", "click the Hint button to eliminate one of the incorrect answers"); `breakapart-3-doubles-first-box.png`, `breakapart-4-doubles-total.png` (four numerals, a Hint button). That a child then tries again is our inference | shown once |
| R155 | His game runs a clock that counts up, and each wrong pick or hint adds 5 seconds to the final time. This is the fact only. Our games stay untimed (R120, ADR 0010). | OG `breakapart-1-modes.png`; clock in `breakapart-3-doubles-first-box.png`, `breakapart-4-doubles-total.png` | shown once |
| R156 | A round is five problems. | OG `breakapart-3-doubles-first-box.png`, `breakapart-4-doubles-total.png` | shown once |
| R157 | The four numerals offered are four consecutive numbers, in no order (6, 7, 8, 9 for the double; 15, 16, 17, 18 for the total of 8 + 9). They include the number in the sum and the double's own total (8 + 8). | OG `breakapart-3-doubles-first-box.png`, `breakapart-4-doubles-total.png` | shown once on the consecutive numbers; that the others are the likely wrong answers is inferred (R126) |
| **Subitizing game** | | | |
| R158 | It names its mode by the skill and the range: Subitize, within 10. | OG `math-limbo-1-subitize-start.png` | shown once; no other mode is shown |
| R159 | The picture is a ten frame of two rows of five, with the top row full before the bottom row starts: 9 is five and four, 7 is five and two, 8 is five and three. This agrees with R38 to R40 and R63. Every cell holds the same kind of picture (cats, cars, bats), and the kind changes from question to question. The pictures are animals and vehicles, not plain circles. | OG `math-limbo-2-nine.png`, `math-limbo-3-seven.webp`, `math-limbo-4-eight.png` | shown once, in three screens; R42 and R130 are about circles (Q23) |
| R160 | The child answers by choosing a numeral. In one question screen all ten, 1 to 10, are offered together. | OG `math-limbo-2-nine.png` | shown once; later screens offer fewer (Q19) |
| **Numerals-only game** | | | |
| R161 | There are no objects and no ten frame. Six numeral tiles sit under sets of three boxes labelled Set 1, Set 2, Set 3 (one set in the first screen, three in the other two). In the two filled sets the third number is the sum of the first two (2, 5, 7 and 2, 7, 9), and the same tile (2, and 7) is used in both. So a set is two parts and their total, and a tile can be used again. | OG `numskill-1-one-set.webp`, `numskill-2-three-sets.png`, `numskill-3-two-sets-filled.png` | inferred from two filled sets; no prompt is shown (Q20) |
| R162 | A numeral placed in a box keeps the colour of its tile. | OG `numskill-3-two-sets-filled.png` | shown once; what the colours mean is not settled (Q20) |
| **Ten frame game** | | | |
| R163 | The child shows a number by touching cells of an empty ten frame, two rows of five laid horizontally. The tutorial's finger is on a cell of the top row. | OG `ten-frame-mania-tutorial.png` | shown once; that this is his on-screen form of "show me" (R17), and the direction numeral to picture (the red 4 is the likely number to show), are inferred; fill order is not shown |
| R164 | The number has to be shown before a moving ball finishes a path, so the time is the ball's. This is the fact only. Our games stay untimed (R120, ADR 0010). | OG `ten-frame-mania-tutorial.png` | shown once |

Already in the book and confirmed by these screens, so not repeated: the ten frame in two rows with the top row first (R38 to R40, R63), the bond written under the second number of an addition (R56), the equation written horizontally (R57), a part and a total with a question mark for the unknown (R55), and the bond drawn joined (R52, but see Q22).

---

## How to use this page

Every teaching page in `docs/teaching/` cites the rule numbers it follows and lists any deliberate difference, with the reason. The owner must agree to each difference ([ADR 0010](../adr/0010-his-teaching-is-the-reference.md)).

The fidelity check in `docs/fidelity/` is run against this page: each rule is checked in the game, and a game with an unrecorded difference does not merge to `main`. When the owner shares more of his material, add or change rules here first, and mark each change with its source and label.

Which rules a test holds, which are checked by review only, and which are not built: the coverage map in [the fidelity record](../fidelity/README.md), section 12 (2026-11-12).
