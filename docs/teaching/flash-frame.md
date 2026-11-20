# Flash frame

A frame of counters flashes; the child says how many, then how many more make the next five, ten or twenty. Code: [src/games/flash-frame/](../../src/games/flash-frame/). Shared notes and the rule for this page: [README.md](README.md). Words in **bold** are defined in [CONTEXT.md](../../CONTEXT.md).

## Skills and stages it views

Flash frame is a view onto these skills of the shared **skill model** ([engine.md](../engine.md)). It never keeps its own progress; every question comes from `planSession` and every answer goes back through `recordAnswer`.

| Skill | Grade | Picture | Stages |
| --- | --- | --- | --- |
| `k-see-to-5`: see 1 to 5 and say how many more make 5 | K | **five frame** | counters, blank, numerals, missing, fast |
| `k-see-6-to-10`: see 6 to 10 as 5 and some more | K | **ten frame** | counters, blank, numerals, missing |
| `k-more-to-10`: how many more make 10 | K | ten frame | counters, blank, numerals, missing |
| `k-teens`: teen numbers as 10 and n | K | two ten frames | counters, blank, numerals, missing |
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
- A right answer gets a short celebration between questions that restates the maths: "7 and 3 make 10."; a teen as "A 10 and a 4 is called 14." ("an" before a number said with a vowel sound: "A 10 and an 8 is called 18."; tested over every line every skill can say) The design asks for under 2 seconds; how the app meets that is an open question for the owner ([app.md](../app.md), "Celebration").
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
- **16 skills share 12 mastery creatures** until the owner restyles the rewards ([app.md](../app.md), Rules, "Rewards"). His guide says nothing about rewards; his lesson games show a star count (Q16).

Decided 2026-11-19, not a difference: **the flash starts at 3 seconds** and steps down to 0.5 s (R118). 3 s is one of his tool's choices (2 s by default; his grade 1 guide says 2 s, R115); no study tests any duration, so it stays a judgement to tune by watching. Recorded in the engine.

Differences not yet agreed (judgement, for the owner):

- **One form for 1 to 5**, the one-row five frame; his kindergarten sheets use both a strip of five and a two-row frame (R41).

Not built yet (open, not agreed differences):

- **Quantities to 100 in kindergarten** (R95): the owner decided on 2026-11-11 that kindergarten sees quantities to 100, as he places it; our kindergarten stops at teens until it is built (the ADR 0001 cap widens then).
- **Comparing two quantities side by side** (R15, R48, R90, R97).
- **The second showing, "look again", and a replay counted as help** (R117, decided 2026-11-19). Today the picture comes back after a right answer (for "how many more", and in the celebration) and after a helped wrong first try, and stays; after a wrong answer on a delayed check or placement nothing is shown; the child cannot ask to see the flash again ([app.md](../app.md) Interpretation 2), and nothing records a replay as help. Work to do: [fidelity](../fidelity/README.md) change 16.
- **"Five and some more" before 6 to 10 are flashed** (R180, decided 2026-11-19): today `k-see-6-to-10` flashes from its counters stage, and no line says "5 and some more". Work to do: fidelity change 19.
- **Mixed equation formats and "=" read as "is the same as"** (R20, decided 2026-11-19): the missing stage writes only 7 + ☐ = 10 and 10 + ☐ = 14. Work to do: fidelity change 15.
- **A teen's go-to bond as expanded form** (R61), said as a bond.
- **"Show me" and "How do you know?"** (R17, R18).

## Sources

Labels follow [README.md](README.md). Nothing here is cited more strongly than in [design.md §7](../design.md#7-evidence-and-its-limits).

| Choice | Source | How it was checked |
| --- | --- | --- |
| Number ranges within the grade caps; speed only within 5 (K) and 10 (grade 1) | CCSS K.OA.5, 1.OA.6, 2.OA.2 | **secondary summary** |
| Stages fade from counters to blank frame to numerals | Concreteness fading, Fyfe et al. 2014 | **abstract only** |
| No decoration or animation on the question | Hirsh-Pasek et al. 2015; Meyer et al. 2021 | **abstract only** / **snippet only** |
| Delayed checks on later days | Spacing meta-analysis (g = 0.28, 27 studies) | **snippet only**; age range not seen |
| Ten frames in rows, anchor at 5 then 10, "how many" tied to "how many more", groups not ones; every line's wording | His teaching, as the rule book records it (rules R1, R2, R5, R38 to R47) | **full text read** (rules.md) |
| Flash durations from 3 s toward 0.5 s, and how they step | His tool offers static, 3, 2, 1 and 1/2 s, 2 s by default, and his grade 1 guide says 2 s (R115); 1 s and 0.5 s for teens by the end of kindergarten (R116). No study tests any duration ([research](../research/subitizing-and-flash-time.md), no evidence). The 3 s start is one of his tool's choices; the steps are ours (R118) | **judgement** |
| Predict, then check, at ages 5 to 7 | No source found; the Flash prototype is meant to test it | **judgement** |
| Picture comes back for "how many more" after a right count | Throwaway prototype design | **judgement** |
| Celebration length, play break content, off-screen prompt wording | None | **judgement** |
| A full frame's question kept, and its lines ("How many more do you need to make 10?", "You have 10 already. You need 0 more.") | The reference was searched for what he does with a full frame and says nothing about it; he does accept 0 as a part (KE "zero are green") | **judgement** |
| A quick repeat tap on the same key does not answer the next part or the fix; a quick tap on another key does | None; a guard against an accidental double tap, not a time limit on answers | **judgement** |

No play has been watched with this version of the game, so nothing here is **observed** yet.
