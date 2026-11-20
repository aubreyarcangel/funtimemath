# Measurements for Interpretation 62: Wide pictures are drawn stacked on a phone held upright

Measured for [Interpretation 62](../62-wide-pictures-stacked-on-a-phone-held-upright.md) (issue #105), in Chromium at device scale 2 (an iPhone 16 is 3), on branch `claude/nifty-archimedes-nppd03`, 2026-11-15. Not checked on a real phone or in Safari.

**Wide against stacked, upright** (`npm run measure -- --all --sizes 393x659,393x852 --insets 0 --worlds rex --stage counters --base <wide>`, where the base is this branch with every picture drawn `wide`, a local commit made only to measure): one counter's diameter in px, the counters stage; within 100, the working frame's counter and a small ten's counter.

| Picture (skill) | 393 × 659 wide | 393 × 659 now | 393 × 852 wide | 393 × 852 now |
| --- | --- | --- | --- | --- |
| Two ten frames (k-teens, g1-see-to-20) | 23.6 | 41.5 | 23.6 | 48.5 |
| Ten frames to 100 (k-see-21-to-50, k-see-51-to-100) | 9.3 | 12.7 | 9.3 | 19.5 |
| Bond builder's split of a ten frame (k-split-to-10, k-join-to-10, g1-pairs-to-10) | 23.1 | 41.2 | 23.1 | 48.1 |
| Bond builder's split of a five frame (k-split-to-5, k-join-to-5) | 23.1 | 48.1 | 23.1 | 48.1 |
| Make-ten, both ways (g1-add-across-10, -other-way) | 20.5 | 35.5 | 20.5 | 42.8 |
| Five and five | 20.5 | 34.3 | 20.5 | 42.8 |
| Subtracting across 10, all three methods | 23.5 | 30.2 | 23.5 | 39.8 |
| The next ten (tens and ones), working frame / small ten | 23.6 / 4.3 | 48.5 / 8.7 | 23.6 / 4.3 | 48.5 / 8.7 |
| 87 + 7 and 25 − 6, working frame / small ten (`rows` at 659, `stacked` at 852) | 20.5 / 4.2 | 20.5 / 8.8 | 20.5 / 4.2 | 35.4 / 7.2 |
| Shifting a ten, working frame / small ten (`rows` at 659, `stacked` at 852) | 23.6 / 4.3 | 23.6 / 9.0 | 23.6 / 4.3 | 36.9 / 6.6 |

Match maker is not redrawn (decision 5): its strip of 20 stays 12 px upright, as Interpretation 61 measured. At the other stages the figures follow the same picture with a different room above it: ten frames to 100 at the numerals stage 11.4 px at 393 × 659 (19.5 at 393 × 852); 87 + 7 and 25 − 6 at the numerals stage 17.6 / 7.5 px (33.2 / 6.7), at the missing stage 20.5 / 8.8 (40.5 / 8.2); shifting a ten at the numerals stage 20.2 / 7.7 (33.6 / 6.1).

---

**Why 700 px** (the same run, the base this branch with the within-100 pictures that have a second place always `stacked` upright, then always `rows`): working frame / small ten, px.

| Picture | 393 × 659 stacked | 393 × 659 rows (chosen) | 393 × 852 rows | 393 × 852 stacked (chosen) |
| --- | --- | --- | --- | --- |
| 87 + 7, 25 − 6 | 22.3 / 4.5 | 20.5 / 8.8 | 20.5 / 8.8 | 35.4 / 7.2 |
| Shifting a ten | 23.6 / 4.2 | 23.6 / 9.0 | 23.6 / 9.0 | 36.9 / 6.6 |

---

**Every skill upright and sideways, every stage** (`npm run measure -- --all --phone --stages all`): all 25 skills at every stage each has, at 393 × 659 and 393 × 852 (bottom inset 0 and 34 px) and 852 × 393 and 852 × 283 (inset 0 and 21 px), both worlds, every state with one wrong try per part: **no problem**; exit 0.

**Against the end of the phone layout ticket** (`--base 2e03cb1`, the same run, with screenshots): 10592 screens from 3008 questions; no problem, new or old; exit 0. Differences only where the note lists a change from the prototype the owner tried, and only upright: subtracting across 10, all three methods and every stage, the picture a little larger (393 × 659: drawing 216.1 × 361 px, not 210.2 × 361, counters 30.2 px, not 29.3; 27.3, not 26.6, with the inset; 393 × 852: drawing 285.1 × 476.2, not 285.1 × 489.5, the counters as before), from its work room standing 16 units above the place instead of 40; shifting a ten at 393 × 852, every stage, the picture a little taller (drawing 285.1 × 308.6 px, not 286.3 × 289.4; counters 36.9 px, not 37.1), from the room under the working frame for its arrow to turn onto the top of the ten's new place. Nothing differs sideways.

**The iPad** (`npm run measure -- --all --base origin/main --fail-on-diff`): all 25 skills at the four iPad sizes and the three insets at 1024 × 768, both worlds: 2904 screens, **no difference** from `main`; exit 0. The problems listed are `main`'s own (Flash frame's two ten frames at 1024 × 768 with an inset of 20 or 34 px, in measuring.md's known problems), word for word.

**Nothing a child sees or hears changed where there is no phone** (`npm run walk -- --base origin/main`; the walk has no `matchMedia`, so every picture is `wide`): 29,256 walks and 95,053 states on each side; 66,790 differences, every one in Make-ten mover's page markup, the same count as Interpretation 61's (its stage element's `data-stage`); none in speech, maths shown or answers recorded; no walk throws. Against the end of the phone layout ticket (`npm run walk -- --base 2e03cb1`): **no difference**, so every one of those is Interpretation 61's.

---

**A phone held sideways is not rearranged.** With Safari's tab bar (852 × 283) the pictures to 100 stay small, and this ticket leaves them so (the owner plays upright). The counters stage, inset 0 / inset 21 px: ten frames to 100, 10.4 / 7.1 px (at the numerals stage 7.5 / 4.2); 87 + 7 and 25 − 6, the working frame 10.7 / 5.9 px and a small ten 2.2 / 1.2 px; shifting a ten 12.3 / 6.8 px and 2.2 / 1.2 px; the next ten 25.9 / 20.5 px and 4.7 / 3.7 px. Without the tab bar (852 × 393) they are larger. These are unchanged from Interpretation 61.

---

**Turning the phone** (a Playwright script against `npm run dev` on this branch, the measuring harness's fixed question, motion on): subtracting across 10 (14 − 6) asked at 852 × 393 is wide; turned to 393 × 659 it is drawn again stacked at once, the pad still there; back to 852 × 393 wide; to 393 × 852 stacked; the answer then taken. 87 + 7 at 393 × 659 (`rows`): turned to 393 × 852 and then 852 × 393 during the group's move, the moving piece stays the same element and its animation runs on; when the move ends the pad's state is drawn wide, for the screen then; 90 picked, then turned to 393 × 852 (stacked) and 393 × 659 (rows), 90 stays picked and the 4 answers 94. Fourteen flashed at 852 × 393, turned to 393 × 659 a second into a 2 s flash: the same picture element, still wide, seen about 2033 ms; then drawn stacked. No page error.

**Moves by eye, upright at 393 × 852, motion on** (each animation frozen at 0, a quarter, half, three quarters and its end through the Web Animations API): make-ten (8 + 6), the 2 lift off their gold tiles in b's place and travel up and to the right into the frame's last two boxes, over the place's counters, then the frame turns the tens colour; 25 − 6, the last small ten lifts, grows as it comes down and settles exactly on the working frame; shifting a ten (43), the last small ten lifts, grows as it travels down and to the left across the working frame and lands on its new place under it, the arrow ending at that place's top; Bond builder's split (8 = 5 + ?), the 5 slide straight up out of the covered frame into their place. Each lands where the still picture after it draws it.
