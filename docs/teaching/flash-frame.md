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
| **blank** | An empty frame. The amount is only spoken ("Picture 7 counters…"). | How many more make the target. Teens: what number. | Visualising the frame without the counters. The voice gate applies: muted, it does not count. |
| **numerals** | Numerals only, no frame ("You have 7…"). | How many more. Teens: what number "10 and 4" is. | The same fact with symbols, only after the counters stage has passed (the engine's order rule). |
| **missing** | An equation with a box: 7 + ☐ = 10, 10 + ☐ = 14. | The missing part. | The part-part-total relation in symbols. |
| **fast** | Counters flashed at the current duration (down to 0.5 s). | How many, then how many more. | Speed applies only within 5 (kindergarten) and within 10 (grade 1). |

Throughout:

- Counters sit in rows, fives first, and appear and hide as one group, never one at a time. A full ten shown with more ones is drawn in the tens colour; ones are in the ones colour, the same in every game.
- Every prompt is spoken, with a tap-to-repeat button. Answers are taps on a big number pad. The answer is never timed; only the picture's display time shrinks, by the engine's rule.
- After a wrong first try on a helped question there is no buzzer and no "wrong": the model (the frame with its counters) appears and stays, and the child fixes the answer with it in view. This is the "predict, then check" step. A second miss shows the answer with the model, calmly, and moves on.
- A right answer gets a short celebration between questions that restates the maths: "7 and 3 make 10." The design asks for under 2 seconds; how the app meets that is an open question for the owner ([app.md](../app.md), "Celebration").
- A repeat tap does not answer for the child. "How many more" is asked on a pad of the same size right after "how many", and a fix on the same pad, so the second tap of a quick double tap on the same key (beginning less than 400 ms after the first) is ignored; a quick tap on another key answers at once, so a child who knows both numbers, or corrects at once, is not held up. Any tap that begins later answers as usual ([app.md](../app.md), "Pad guard"). It is not a time limit on answers.
- **Delayed checks** and placement look exactly like practice up to the answer. After a wrong first try they move on without the reveal.
- The session ends with one **off-screen prompt**: show it on your fingers, build it with real cubes, or tell a grown-up.

## Sources

Labels follow [README.md](README.md). Nothing here is cited more strongly than in [design.md §7](../design.md#7-evidence-and-its-limits).

| Choice | Source | How it was checked |
| --- | --- | --- |
| Number ranges within the grade caps; speed only within 5 (K) and 10 (grade 1) | CCSS K.OA.5, 1.OA.6, 2.OA.2 | **secondary summary** |
| Stages fade from counters to blank frame to numerals | Concreteness fading, Fyfe et al. 2014 | **abstract only** |
| No decoration or animation on the question | Hirsh-Pasek et al. 2015; Meyer et al. 2021 | **abstract only** / **snippet only** |
| Delayed checks on later days | Spacing meta-analysis (g = 0.28, 27 studies) | **snippet only**; age range not seen |
| Ten frames in rows, anchor at 5 then 10, "how many" tied to "how many more", groups not ones | A practitioner's public teaching (design.md §8), read only to inform sequencing | **judgement** |
| Flash durations from 3 s toward 0.5 s, and how they step | No source found | **judgement** |
| Predict, then check, at ages 5 to 7 | No source found; the Flash prototype is meant to test it | **judgement** |
| Picture comes back for "how many more" after a right count | Throwaway prototype design | **judgement** |
| Celebration length, play break content, off-screen prompt wording | None | **judgement** |
| A quick repeat tap on the same key does not answer the next part or the fix; a quick tap on another key does | None; a guard against an accidental double tap, not a time limit on answers | **judgement** |

No play has been watched with this version of the game, so nothing here is **observed** yet.
