# Measurements for Interpretation 79: The tiger's other acts

Measured for [Interpretation 79](../79-the-tigers-acts.md).

Measured on 2026-12-27 in headless Chromium with WebGL drawn in software (SwiftShader), through `tools/flight/harness.html`. Not checked on a real iPad or phone, or in Safari: their speed, touch and sound.

## What each act costs to draw

`renderer.info` at the busiest frame of the whole act, from the flight check at 1180 × 820 and 1024 × 768; the phone sizes are the same or a little less. Star tracks draws more for a picture with more stars.

| Act | Draw calls | Triangles | Points |
| --- | --- | --- | --- |
| Flight (cloud canyon) | 124 | 96,966 | 2,890 |
| Star tracks (crown, 7 stars; rocket, 12) | 106; 125 | 82,534; 83,712 | 1,840 |
| Cloud pounce | 94 | 82,812 | 2,890 |
| Moon dance | 98 | 96,736 | 4,490 |

The flight's chunk grows from 173 to 183 kB gzipped; the app's own code by 1.1 kB.

## The flight check

Every act, left to play itself, at the four iPad and four phone sizes with the phone's insets: the view fills the screen, the top bar's buttons and Moon dance's five stones are on the screen and uncovered, the constellation is wholly on the screen and clear of the top bar, and the rest card follows. On the first run Star tracks' rocket reached under the top bar's strip at 852 × 283 (its top star at 46, the bar down to 60); the picture is now smaller and lower on a screen that low.

## Played by pointer

At 1024 × 768, by pointer events on the view: one quick drag over all of the crown's stars led the tiger to every one; three taps on clouds, made faster than the tiger pounces, gave three pounces and three stars; four stones tapped gave their four moves, then the dance.
