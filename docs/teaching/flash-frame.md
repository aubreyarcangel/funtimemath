# Flash frame

A frame of counters flashes; the child says how many, then how many more make the next five, ten or twenty. Past 20 (kindergarten), ten ten frames flash and the child says how many, as tens and ones. Code: [src/games/flash-frame/](../../src/games/flash-frame/). Shared notes and the rule for this page: [README.md](README.md). Words in **bold** are defined in [CONTEXT.md](../../CONTEXT.md).

## Skills and stages it views

Flash frame is a view onto these skills of the shared **skill model** ([engine.md](../engine.md)). It never keeps its own progress; every question comes from `planSession` and every answer goes back through `recordAnswer`.

| Skill | Grade | Picture | Stages |
| --- | --- | --- | --- |
| `k-see-to-5`: see 1 to 5 and say how many more make 5 | K | **five frame** | counters, blank, numerals, missing, fast |
| `k-see-6-to-10`: see 6 to 10 as 5 and some more | K | **ten frame** | counters, blank, numerals, missing |
| `k-more-to-10`: how many more make 10 | K | ten frame | counters, blank, numerals, missing |
| `k-teens`: teen numbers as 10 and n | K | two ten frames | counters, blank, numerals, missing |
| `k-see-21-to-50`: see 21 to 50 at a glance, as tens and ones | K | ten ten frames | counters, blank, numerals, missing |
| `k-see-51-to-100`: see 51 to 100 at a glance, as tens and ones | K | ten ten frames | counters, blank, numerals, missing |
| `g1-see-to-20`: see 11 to 19 and say how many more make 20 | 1 | two ten frames | counters, blank, numerals, missing |

A grade 1 profile also meets the kindergarten skills here first, as unhelped placement sets.

## What the child does, and why

| Stage | What the child sees and hears | Answer | Why |
| --- | --- | --- | --- |
| **counters** | "Look!" The frame **flashes** its counters, then they hide; the empty frame stays. | How many, then (after a right count, with the counters back in view) how many more make 5, 10 or 20. Teens: how many. | Seeing a quantity at a glance in structured rows, anchored at 5 and 10, and always tying "how many" to "how many more". Grouped seeing: a flash too short to count by ones. |
| **blank** | An empty frame. The amount is only spoken ("Picture 7 counters. How many more make 10?"; teens "Picture a 10 and a 4. What number is that?"). | How many more make the target. Teens: what number. | Visualising the frame without the counters. The voice gate applies: muted, it does not count. |
| **numerals** | Numerals only, no frame ("You have 7. How many more make 10?"; teens "A 10 and a 4. What number is that?"). | How many more. Teens: what number a 10 and a 4 is. | The same fact with symbols, only after the counters stage has passed (the engine's order rule). |
| **missing** | An equation with a box: 7 + ☐ = 10, "What goes with 7 to make 10?"; 10 + ☐ = 14, its numbers labelled (part, part, total), "The total is 14. One part is 10. What's the other part?". | The missing part. | The part-part-total relation in symbols. |
| **fast** | Counters flashed at the current duration (down to 0.5 s). | How many, then how many more. | Speed applies only within 5 (kindergarten) and within 10 (grade 1). |

Throughout:

- Counters sit in rows, fives first, and appear and hide as one group, never one at a time. A full ten shown with more ones is drawn in the tens colour; ones are in the ones colour, the same in every game.
- Every prompt is spoken, with a tap-to-repeat button. Answers are taps on a big number pad. The answer is never timed; only the picture's display time shrinks, by the engine's rule.
- After a wrong first try on a helped question there is no buzzer and no "wrong": the model (the frame with its counters) appears and stays, and the child fixes the answer with it in view. This is the "predict, then check" step. A second miss shows the answer with the model, calmly, and moves on.
- A right answer gets a short celebration between questions that restates the maths: "7 and 3 make 10."; a teen as "A 10 and a 4 is called 14." ("an" before a number said with a vowel sound: "A 10 and an 8 is called 18."; tested over every line every skill can say) It stays until its line has been said, then a short hold (owner decision, 2026-11-12: [app.md](../app.md), "How long worked maths stays").
- A repeat tap does not answer for the child. "How many more" is asked on a pad of the same size right after "how many", and a fix on the same pad, so the second tap of a quick double tap on the same key (beginning less than 400 ms after the first) is ignored; a quick tap on another key answers at once, so a child who knows both numbers, or corrects at once, is not held up. Any tap that begins later answers as usual ([app.md](../app.md), "Pad guard"). It is not a time limit on answers.
- **A full frame** (5 on the five frame, 10 on the ten frame: an answer of 0) keeps its question, since 0 is a real answer, in natural words: "How many more do you need to make 10?" at every stage ("You have 10." before it at the numerals and missing stages, "Picture 10 counters." at the blank stage), help "Let's look together." with it (there are no empty boxes to look at), a wrong fix "It's 0. You have 10 already.", and the celebration "You have 10 already. You need 0 more." (the card still shows 10 + 0 = 10). It never says "What goes with 10 to make 10?" or "10 and 0 make 10.". His material does not say what he does with a full frame, so this is **judgement**.
- **Delayed checks** and placement look exactly like practice up to the answer. After a wrong first try they move on without the reveal.
- The session ends with one **off-screen prompt**: show it on your fingers, build it with real cubes, or tell a grown-up ("Tell a grown-up. What goes with 7 to make 10?"; teens "Build a 10 and a 4 with real cubes! What number is that?", "Tell a grown-up what a 10 and a 4 is called!").

## Following his teaching (ADR 0010)

Rule numbers are from [rules.md](rules.md); the source codes are its.

| Point | Rules | Where in the reference | What Flash frame does |
| --- | --- | --- | --- |
| "How many?", then "How many more make 10?"; the aim is both | R1 | PD "should be getting to both"; BW "how many more makes 10" | Every counters question asks both |
| "What goes with 7 to make 10?", never "7 and what make 10" or "needs how many" | R2 | BW "what goes with eight"; PD | The missing stage and the off-screen prompt say it |
| Teens: "A 10 and a 4 is called 14", "What number is that?"; never counted up | R5, R113 | DT "10 and two is called 12"; PD "called 15"; DT "what number is that" | Every teen line; never "10 and 4 make 14" (tested) |
| A teen's missing part as a bond, labelled | R8, R55 | KE "what's the other part", "label things part, part, total" | 10 + ☐ = 14, labelled, "The total is 14. One part is 10. What's the other part?" |
| Ten frame in rows, filled left to right, top row first; anchor at 5 then 10 | R38 to R40 | SC "start with rows", "we anchor it five" | Every frame |
| A ten in one colour, the ones in another; a teen as a ten and the ones apart | R45 to R47 | PD "same color for tens"; BW | A full ten beside more ones is the tens colour |
| See quantities at a glance, often; flash, then check | R63 to R65, R35 | PD "subitizing is the main one"; PD "close your eyes ... then check" | The flash, then the model after a wrong first try |
| The teacher sets the display time (his tool: static, 3, 2, 1 or 1/2 s, 2 s by default); 1 s and 0.5 s with teens by the end of K; not 0.5 s at the start | R115, R116, R118 | PD "half a second with K in September? No"; OT G1 L31, K L25 (Customize) | The engine shortens it from 3 s by accuracy; answers never timed |
| Never rush | R119 to R121 | KE "should they be rushed? Never" | Answers untimed; the flash is a display time only |
| Point or highlight; the maths never depends on "left" or "right"; neither word in kindergarten (decided 2026-11-19) | R16, R139 | SC, PD; RS equal sign | No line says left or right, for either grade (tested; stricter than R16 for grade 1, which allows the word beside a highlight) |

Deliberate differences, **owner agreed, 2026-11-11**:

- **"Were you right?" is not asked after the reveal** (R22, R127). After a wrong first try the model appears and the child fixes the answer; nothing asks them to say whether they were right.
- **39 skills share 12 mastery creatures** until the owner restyles the rewards ([app.md](../app.md), Rules, "Rewards"). His guide says nothing about rewards; his lesson games show a star count (Q16).

Deliberate difference, **owner agreed, 2026-11-14** (issue #102, decisions 3 and 4, after trying the prototype on a phone):

- **On a phone held upright, the pictures of two or more frames are drawn stacked** ([Interpretation 62](../app/62-wide-pictures-stacked-on-a-phone-held-upright.md)): two ten frames one above the other, the ten on top; ten frames to 100 in five rows of two frames, filled a column at a time, so the left column is the first 50 and a full column is fifty, as a full top row is on the iPad. The iPad, held either way, and a phone held sideways draw them as before: side by side, and two rows of five frames (whose note, Interpretation 50, says the arrangement is the same in both orientations; a phone held upright is the exception). A five frame or a ten frame is never rearranged. The reason is size: upright the screen is narrow, and stacked the counters are about twice as large (the figures are in the Interpretation). What the reference says (checked 2026-11-14; rules Q1, and issue #102's summary): his material is silent on how these pictures are arranged, or leans towards stacking: one grade 1 worksheet card stacks two ten frames (G1 `02tt11.pdf` p.4), and he says "take two from the bottom and move it up" (BW) and "move those four down here" (PD). No rule says how a picture or an answer key is arranged. So stacking breaks no rule of his; it differs from this game's own wide picture, which stays the iPad's. (2026-11-19: his tool, now recorded, stacks the two frames of a teen, R171, and shows a quantity to 50 as upright frames in one row, TG G1 U8 image01; it still states no rule, rules Q1.)

Decided 2026-11-19, not a difference: **the flash starts at 3 seconds** and steps down to 0.5 s (1 s past 20) (R118). 3 s is one of his tool's choices (2 s by default; his grade 1 guide says 2 s, R115); no study tests any duration, so it stays a judgement to tune by watching. Recorded in the engine. Also not a difference: **answers untimed** (R178; only the picture's display time shrinks) and **counting on never blocked** (R179). Nothing times an answer (response times are recorded but used by nothing), and nothing checks how an answer was found (nothing to build: [fidelity](../fidelity/README.md) change 20).

Differences not yet agreed (judgement, for the owner):

- **One form for 1 to 5**, the one-row five frame; his kindergarten sheets use both a strip of five and a two-row frame (R41).

Not built yet (open, not agreed differences):

- **"How many more make 40?" after a quantity past 20.** His demonstration asks it ("how many more do you need to make? 70?", as the captions have it, said of 63). Not decided by the owner; left out of the first slice of quantities to 100 (below). His tool asks it too: "How many more makes 50?" of 42 (TG G1 U8 image01).
- **Comparing two quantities side by side** is built, as [Match maker](match-maker.md) (issue #14); Flash frame itself still shows one quantity at a time.
- **The second showing, "look again", and a replay counted as help** (R117, decided 2026-11-19). "Look again" is for practice and warm-up questions; it is not offered on a delayed check or a placement question (decided 2026-11-20; after a miss there, see "After a wrong answer" below). Today the picture comes back after a right answer (for "how many more", and in the celebration) and after a helped wrong first try, and stays; after a wrong answer on a delayed check or placement nothing is shown; the child cannot ask to see the flash again ([Interpretation 2](../app/02-no-show-it-again-before-the-first-answer.md)), and nothing records a replay as help. Work to do: [fidelity](../fidelity/README.md) change 16.
- **"Five and some more" before 6 to 10 are flashed** (R180, decided 2026-11-19): today `k-see-6-to-10` flashes from its counters stage, and no line says "5 and some more". Work to do: fidelity change 19.
- **Mixed equation formats, and "is the same as" for a written equation read aloud** (R20, decided 2026-11-19; its wording decided 2026-11-20: follow him): the missing stage writes only 7 + ☐ = 10, 10 + ☐ = 14 and, past 20, 30 + ☐ = 37. The formats stay the main work: total-first, both-sides and true or false equations. Whenever a line reads a written equation aloud, the equal sign is said "is the same as"; "is" and "makes" stay for lines that only work something out. Lines said today while their equation is on screen ([present.ts](../../src/games/flash-frame/present.ts)): the celebration, the card 7 + 3 = 10 said "7 and 3 make 10." (30 + 7 = 37, "30 and 7 make 37."; 10 + 4 = 14, "A 10 and a 4 is called 14."; lines 176 and 245 to 251), and the answer said after a wrong fix at the missing stage over the written question, "It's 3. 7 and 3 make 10." over 7 + ☐ = 10 (line 242). Said with no equal sign written: the same answer at the counters, blank and numerals stages (the numerals stage writes 7 to 10, or 10 + 4). Not decided, and open: which of these lines count as reading an equation aloud, and so change; it is to be agreed with the owner when fidelity change 15 is built. Among the cases noticed: the teen line names the teen as R5 asks ("is called"), so R5 also governs it; and answers said over a written question at the missing stage. Work to do: fidelity change 15.
- **After a wrong answer, the model and a second try** (R177, decided 2026-11-19): a practice or warm-up question already does it (the picture comes back as the model with "Let's look together", and the question is asked again). **Decided 2026-11-20** for delayed checks and placement questions (R117, R177; [ADR 0002](../adr/0002-mastery-accuracy-window-plus-delayed-checks.md) as clarified that day: "unhelped" means no help before the answer is recorded): on a delayed check the answer is recorded first, with no hint, no "look again" and no second try, so nothing is shown again before the answer is recorded; after a miss the picture is then shown, and the miss stands. A placement question stays as it is: nothing is shown after a miss. Today a delayed check or a placement question, after a wrong answer, says "Next one." with the flashed picture still hidden and no second try, so placement already does what was decided. After a right answer on a delayed check the game today shows the celebration, with the picture, as after any right answer ([present.ts](../../src/games/flash-frame/present.ts) line 245; `src/session/runner.ts` line 192); the decision does not change that. Work to do: show the picture after a missed delayed check (fidelity changes 16 and 24).
- **A teen's go-to bond as expanded form** (R61), said as a bond.
- **"Show me" and "How do you know?"** (R17, R18).

## Quantities to 100 (issue #13)

Two kindergarten skills after the teens: `k-see-21-to-50`, then `k-see-51-to-100` (owner decision, 2026-11-11). The kindergarten **grade cap** widened for them by the [ADR 0001](../adr/0001-grade-caps-and-depth-stages.md) amendment ([design.md §2](../design.md#grade-caps)). Each opens when the one before passes its counters stage. A grade 1 profile places both, like every kindergarten skill.

What the reference says comes from one transcript, PD (`PD_K-2_Intervention_and_Enrichment_AM_transcript.md`). Its captions are auto-generated and garbled in places; the quotes below are the captions' words, not a checked transcript. The ranges come from a custom range setting in his subitizing tool, in a passage that names no grade and where he picks circles, not ten frames; the ten frames and the full top row come from flashes of 63 and 82 shown to adults. The 82 flash, and "did you know the top row was full?" said of it, come after "It is now later in the year first grade I'd say, can you write me an equation?", so that flash is framed as grade 1 later in the year, not kindergarten. Kindergarten rests on "we subitize in K up to 100" and "you can certainly do it by the end of K". In the same transcript he lists subitizing lessons and says "This is all in grade one and we subitize starting in K." It leaves unclear which grade's lessons hold the 20 to 50 and 50 to 100 ranges, and whether the range setting he shows is a kindergarten one.

### His design, and where ours is judgement

| Point | His (where) | Ours | Kind |
| --- | --- | --- | --- |
| Kindergarten subitizes to 100, gradually over the year | PD "we subitize in K up to 100", "we do it gradually throughout the whole year" (R95) | Two skills in the kindergarten map | his; **owner decision** to follow it |
| Range: 20 to 50 first, 50 to 100 later in the year | His tool's range setting, PD "the range of numbers 20 to 50", "later in the year ... 50 to a hundred"; no grade named | 21 to 49, then 51 to 99, in kindergarten | taken from his tool's setting; that it is kindergarten's is our reading (**judgement**); the exact ends are ours (next row) |
| Never a multiple of ten | Silent. His two examples, 63 and 82, are not multiples of ten | Each quantity is tens and 1 to 9 ones, as a teen is 10 and 1 to 9; a multiple of ten would have no part-filled frame in the ones colour | **judgement**: 30, 40, 50 and 100 are left out; the owner may add them |
| Ten frames, full rows read at a glance | PD "did you know the top row was full?" (said of 80); "if all of them were full" (100): flashes shown to adults. In the range-setting passage he picks circles | Ten full-size ten frames, each filled top row first (R38 to R40), the top row of frames filling first, the empty frames in view | his adult demonstration (ten frames, a full top row); **owner chose** the picture from mock-ups (option C) |
| Two rows of five frames | Not shown in the transcript. Since 2026-11-19 (rules Q24): his guide pictures his tool's screen for 42 (range 20 to 50) as five upright ten frames in one row (TG G1 U8 image01), and his expanded-form lesson lays 91 out as upright frames in rows of five (OT G1 L95) | Five frames to a row, two rows | **judgement** (owner agreed it is ours) |
| Tens colour and ones colour | R45, R46 | Full tens in the tens colour, the part-filled frame in the ones colour | his rule; our colours |
| Display time: 1 second by the end of kindergarten | PD "subitize up to 100 in one second", "certainly do it by the end of K" (R95, R116) | Steps down 3 s, 2 s, 1.5 s, 1 s by the usual rule, and stops at 1 s; never 0.5 s | the 1 s floor is his; the 3 s start and the steps are **judgement** (R118). His 0.5 s on 82 was with adults |
| Flash, then "how many" | PD "Let's do one second ... show me with your fingers. How many you got?" (63) | "Look!", the flash, "How many?" | his |
| A first miss is allowed; the picture then stays | PD "you don't have to get it right the first time ... the third time it sits there" (R117) | After a wrong first try the picture comes back and stays while the child fixes it ("Let's look together. What number is that?") | his, as every Flash frame skill does it; asking for the flash again is not built (R117, above) |
| Answer as tens and ones | PD "Is this teaching expanded form?"; a teen's go-to bond is expanded form (R61, R68) | The tens and ones pad: a tens key, then a ones key | **owner decision** (the pad the app has) |
| "How many more make 70?" after "how many" | PD "how many more do you need to make? 70?" | Not asked | **not decided**: left out of this slice |
| Equation for what was seen | PD "can you write me an equation?" (said for first grade, later in the year) | The numerals stage writes 30 + 7 | partly his; the stage follows `k-teens` |

### Each stage, and what supports it

| Stage | What the child sees and hears | Answer | Support |
| --- | --- | --- | --- |
| **counters** | "Look!" Ten ten frames flash with 37 (three full tens, 7 on the fourth frame), then hide; the empty frames stay. "How many?" | 37 on the tens and ones pad | PD (flash, "how many", 1 s); `k-teens` precedent (one answer, no "how many more") |
| **blank** | The ten frames, empty. "Picture 30 and 7. What number is that?" | 37 on the tens and ones pad | `k-teens` precedent ("Picture a 10 and a 4. What number is that?"); nothing in his material; **judgement** |
| **numerals** | 30 + 7. "30 and 7. What number is that?" | 37 on the tens and ones pad | `k-teens` precedent; PD's "write me an equation" in expanded form |
| **missing** | 30 + ☐ = 37, labelled part, part, total. "The total is 37. One part is 30. What's the other part?" | 7 on the 0 to 10 pad | `k-teens` precedent; R8 and R55 wording |
| **fast** | None | | Design §2: the speed stage applies only within 5 in kindergarten, as for teens |

- A right answer restates it in expanded form: "30 and 7 make 37.", with 30 + 7 = 37 on the card. "Is called" is a teen's name (R5); past 20 his material gives no naming line, so "make" is **judgement**.
- Off-screen prompts follow the teens': "Build 30 and 7 with real cubes! What number is that?" or "Tell a grown-up. 30 and 7. What number is that?". There is no fingers prompt: 37 does not fit on a child's ten fingers, and his "show me with your fingers" for 63 was said to adults (PD).
- A hidden picture holds no answer in the page: while the counters are hidden (before and after the flash, the blank stage, after an unhelped miss) the ten frames' markup is the same for every quantity (tested).
- **Untested:** whether a five-year-old can read the smaller counters in a short flash. A counter is about 30 px across on a landscape iPad and 18 px in portrait ([app.md](../app/50-flash-frames-quantities-to-100.md), Interpretation 50). Check on a real iPad.

## Sources

Labels follow [README.md](README.md). Nothing here is cited more strongly than in [design.md §7](../design.md#7-evidence-and-its-limits).

| Choice | Source | How it was checked |
| --- | --- | --- |
| Number ranges within the grade caps; speed only within 5 (K) and 10 (grade 1) | CCSS K.OA.5, 1.OA.6, 2.OA.2 | **secondary summary** |
| Stages fade from counters to blank frame to numerals | Concreteness fading, Fyfe et al. 2014 | **abstract only** |
| The question screen shows the child's world behind the picture, still and softened under a wash (owner's decision, 2026-11-12, [app.md](../app/56-a-soft-world-behind-the-question.md) Interpretation 56). **His material is silent on backgrounds and decoration** (what it says is about what counters look like: [fidelity record](../fidelity/README.md) section 17). The picture and the maths stay plain and nothing on the question screen moves but the group being carried. The earlier line "No decoration or animation on the question" is kept only for the picture | Owner decision; for the plain picture, Hirsh-Pasek et al. 2015 and Meyer et al. 2021 | **judgement** (the owner's); **abstract only** / **snippet only** |
| Delayed checks on later days | Spacing meta-analysis (g = 0.28, 27 studies) | **snippet only**; age range not seen |
| Ten frames in rows, anchor at 5 then 10, "how many" tied to "how many more", groups not ones; every line's wording | His teaching, as the rule book records it (rules R1, R2, R5, R38 to R47) | **full text read** (rules.md) |
| Flash durations from 3 s toward 0.5 s, and how they step | His tool offers static, 3, 2, 1 and 1/2 s, 2 s by default, and his grade 1 guide says 2 s (R115); 1 s and 0.5 s for teens by the end of kindergarten (R116). No study tests any duration ([research](../research/subitizing-and-flash-time.md), no evidence). The 3 s start is one of his tool's choices; the steps are ours (R118) | **judgement** |
| Quantities to 100: 20 to 50 then 50 to 100 (his tool's range setting, grade not named), ten frames read by full rows (shown to adults), to 100 in kindergarten in 1 s by its end | PD (R95, R116), auto-captions | **full text read** (captions garbled in places); placing the ranges in kindergarten is judgement |
| Quantities to 100: two rows of five frames, no multiples of ten, the 3 s start, "make" in the celebration | None | **judgement** |
| Predict, then check, at ages 5 to 7 | No source found; the Flash prototype is meant to test it | **judgement** |
| Picture comes back for "how many more" after a right count | Throwaway prototype design | **judgement** |
| Celebration length, play break content, off-screen prompt wording | None | **judgement** |
| A full frame's question kept, and its lines ("How many more do you need to make 10?", "You have 10 already. You need 0 more.") | The reference was searched for what he does with a full frame and says nothing about it; he does accept 0 as a part (KE "zero are green") | **judgement** |
| A quick repeat tap on the same key does not answer the next part or the fix; a quick tap on another key does | None; a guard against an accidental double tap, not a time limit on answers | **judgement** |

No play has been watched with this version of the game, so nothing here is **observed** yet.
