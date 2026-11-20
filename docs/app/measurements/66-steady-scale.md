# Measurements for Interpretation 66: Steady scale

Back to [Interpretation 66](../66-steady-scale.md).

**Measured with `npm run measure`** (2026-11-20, Chromium, device scale 2, the font of a cloud session; [measuring.md](../../agents/measuring.md)): the three skills at the counters, numerals and missing stages, every state reached with a wrong first try at each part (asked, helped, each later part and its help, the celebration). The questions (`tools/measure/games.js`): within 5 the false `2 + 1 = 4` (true `2 + 2 = 4`); within 10 the trap `3 + 2 = 5 + 1` (true `3 + 2 = 4 + 1`); within 20 the trap `8 + 3 = 11 + 1` (true `8 + 3 = 10 + 1`). At the four iPad sizes with their insets, Rex's world: 306 screens; at the four phone sizes with their insets, both worlds: 816 screens. **No problem** at either: nothing outside the screen, under the top bar, over the pad's place or over the character's drawing; the celebration card never meets the panel or the statement; the panel, its drawing, the statement and the pad's place are the same box in every state of a question. No known small screen is used.

**Counter diameters** (px; the same in every state and stage of a question):

| Size (bottom inset) | Within 5 | Within 10 | Within 20 |
| --- | --- | --- | --- |
| 1180×820 | 37.6 | 34.3 | 26.6 (side by side) |
| 1024×768 (0, 20, 34) | 33.5, 31.4, 29.9 | 30.7, 28.9, 27.6 | 23.3, 21.7, 20.6 (side by side) |
| 820×1180 | 39.5 | 39.5 | 30.5 (one over the other) |
| 744×1133 | 35.5 | 35.5 | 27.8 (one over the other) |
| 393×659 (0, 34) | 18.3 | 18.3 | 15.7 (one over the other) |
| 393×852 (0, 34) | 18.3 | 18.3 | 18.3 (one over the other) |
| 852×393 (0, 21) | 22.3 | 22.3 | 12.4 (side by side) |
| 852×283 (0, 21) | 19.1, 17.0 | 16.7, 14.8 | 12.4 (side by side) |

Within 20 sideways the scale is limited by the stage's width, beside the pad's column, at both heights. With the pad under the scale, as every other game has it, the first build measured counters of 1.1 to 11.5 px at 852×283.

**Boxes, for example** (the counters stage, asked, inset 0): within 10 at 1180×820 the panel 690.3 × 423.4 at (244.8, 92), the pad's place 1148 × 98; within 20 at 820×1180 the panel 618.9 × 483.2 at (100.6, 247.6), the pad's place 788 × 170; within 20 at 852×283 the panel 448 × 187 at (84, 77), the pad's column 300 × 194 at (540, 83).

**Walked** (`npm run walk -- --skills k-balance-to-5,k-balance-to-10,g1-balance-to-20`): 5,742 walks, 20,342 states; no walk throws.

**Played in Chromium** (2026-11-20, Playwright, the dev server) through the grown-up menu's "Try a game" on Sparkle, with real unforced taps, at 1180×820 and 393×659: every skill at every stage, along three paths on the first question's first part: right first time, a wrong first try then a right fix, and a wrong fix (the answer shown), each played on to the question's end (54 plays; one, at 393×659 within 10 at the numerals stage, timed out tapping the picker's card and was played again). The screenshots, at each answer and with the beam settled, were looked at: nothing overlaps or is cut off, the statement stands over its pans and the equal sign over the stand, the balanced scale's pointer stands in the filled mark, a tipped scale leans toward the side worth more, the help's highlight, lifted covers and written totals are as the teaching page says.
