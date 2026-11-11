# Bond builder

A total is split into two parts; the child says the missing part. The question is "total is part and how many?", for example "5 is 2 and how many?"; at the missing stage the equation is read "2 and what make 5?". Code: [src/games/bond-builder/](../../src/games/bond-builder/). Shared notes and the rule for this page: [README.md](README.md). Words in **bold** are defined in [CONTEXT.md](../../CONTEXT.md).

## Skills and stages it views

Bond builder is a view onto these skills of the shared **skill model** ([engine.md](../engine.md)). It keeps no progress of its own: every question comes from `planSession` and every answer goes back through `recordAnswer`. Each question is one **number bond (part-part-total)**: the engine gives the total and one part, and the answer is the other part.

| Skill | Grade | Picture | Totals and parts | Stages |
| --- | --- | --- | --- | --- |
| `k-split-to-5`: split totals to 5 into two parts in several ways | K | **five frame** | totals 2 to 5, parts 1 to total − 1 | counters, blank, numerals, missing, fast |
| `k-split-to-10`: split totals 6 to 10 into two parts in several ways | K | **ten frame** | totals 6 to 10, parts 1 to total − 1 | counters, blank, numerals, missing |
| `g1-pairs-to-10`: know all pairs for each total to 10, including the missing part | 1 | ten frame | totals 1 to 10, parts 0 to total | counters, blank, numerals, missing, fast |

Bond builder opens for a kindergarten child once `k-see-to-5` passes its counters stage. A new grade 1 profile meets the two kindergarten skills here first, as unhelped placement sets at the counters stage.

## What the child does, and why

| Stage | What the child sees and hears | Answer | Why |
| --- | --- | --- | --- |
| **counters** | The frame with all the counters; "Here are 5." Once that has been said it stays until the child taps the counters (a tap during the line does nothing). Then the part leaves the frame as one group for its own place beside it, and the rest stays in the frame under a plain cover. "5 is 2 and how many?" | The covered part. Then the cover lifts. | Predict, then check: the child commits to how many are hidden, then sees them. The whole stays in view as one quantity before it is split, and the split is a group move, never one by one. |
| **blank** | An empty frame. The total and the part are only spoken: "Picture 5 counters. 5 is 2 and how many?" | The other part. | Visualising the split without counters. The **voice gate** applies: muted, it does not count. |
| **numerals** | A plain part-part-total picture in numerals: the total, and below it the given part and an empty box. | The other part. | The same bond in symbols, only after the counters stage has passed (the engine's order rule). |
| **missing** | An equation with a missing part: 2 + ☐ = 5. "2 and what make 5?" | The missing part. | The part-part-total relation as an equation. |
| **fast** | The total is written. "Look!" The split picture (the part in view, the rest covered) **flashes** at the engine's current duration, then hides; the total stays. | The covered part. | Speed applies only within 5 (kindergarten) and within 10 (grade 1). Nothing is tapped first: the picture is already split. |

Throughout:

- Counters sit in rows of five, fives first. Both parts are drawn in the ones colour, the same in every game; the parts are told apart only by where they sit. The cover is plain and neutral.
- The counters keep their size throughout. The group move and the cover happen while the question is being presented, before it is asked; nothing moves once the question is asked, and with reduced motion nothing slides: the split appears and the question is asked at once. Nothing of the covered part is on the page until the cover lifts.
- Every prompt is spoken, with a tap-to-repeat button. Answers are taps on a number pad from 0 to the skill's largest total (0 to 5 for split-to-5, 0 to 10 otherwise). The answer is never timed; only the fast stage's picture is.
- A right first try gets a short celebration that restates the maths: "2 and 3 make 5." When the parts are equal it says it as groups: "Two groups of 3 make 6." This is the equal-groups way of seeing in [design.md §2](../design.md#depth-never-bigger-numbers): no multiplication sign, not tracked as a skill, and nothing else changes.
- After a wrong first try on a helped question there is no buzzer and no "wrong". At the counters stage the cover lifts and the model stays; at the other stages the counters model (both parts, nothing covered) appears and stays. The child fixes the answer with it in view. A wrong fix shows the answer, calmly, and the question moves on.
- **Delayed checks** and placement look and sound exactly like practice up to the answer. After a wrong first try they move on with "Next one." and nothing is revealed.
- A repeat tap does not answer for the child. After a wrong first try the fix is asked on the same pad, so the second tap of a quick double tap on the same key (beginning less than 400 ms after the first) is ignored; a tap on any other key, however quick, answers the fix, and any tap that begins later answers as usual ([app.md](../app.md), "Pad guard"). It is not a time limit on answers.
- A part of 0 is shown as an empty group, and a covered part of 0 as nothing under the cover (`g1-pairs-to-10` only).

## Sources

Labels follow [README.md](README.md). Nothing here is cited more strongly than in [design.md §7](../design.md#7-evidence-and-its-limits).

| Choice | Source | How it was checked |
| --- | --- | --- |
| Number ranges within the grade caps; speed only within 5 (K) and 10 (grade 1) | CCSS K.OA.5, 1.OA.6, 2.OA.2 | **secondary summary** |
| Stages fade from counters to blank frame to numerals to a missing part | Concreteness fading, Fyfe et al. 2014 | **abstract only** |
| No decoration or animation on the question | Hirsh-Pasek et al. 2015; Meyer et al. 2021 | **abstract only** / **snippet only** |
| Delayed checks on later days | Spacing meta-analysis (g = 0.28, 27 studies) | **snippet only**; age range not seen |
| Part-part-total in structured rows; groups, not ones; predict, then check | A practitioner's public teaching (design.md §8), read only to inform sequencing | **judgement** |
| Predict, then check, at age 5 | No source found. Whether it works for a five-year-old is unproven; it has not been watched in this game | **judgement** |
| A five-year-old can answer a missing part to 10 without counting by ones | Owner report, one sitting, 2026-11-10/11, throwaway Flash frame prototype: the five-year-old answered "how many more make 10" correctly 11 of 12 times without pointing or counting aloud, more slowly than "how many". It is one child, one sitting, a different game, and it says nothing about predict-then-check | **observed** |
| Untimed tap to split; the whole shown and named before it is split | None | **judgement** |
| Equal groups said as "two groups of 3", without notation | design.md §2 | **judgement** |
| The numerals picture: the total above, the parts below | A generic part-part-total picture; no published layout is copied | **judgement** |
| Celebration length, cover look, how a 0 part is shown and said | None | **judgement** |
| A quick repeat tap on the same key, right after a wrong first try, does not answer the fix; another key does | None; a guard against an accidental double tap, not a time limit on answers | **judgement** |

No play has been watched with Bond builder itself, so nothing about this game is **observed** yet.
