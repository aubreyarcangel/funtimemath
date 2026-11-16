# Measurements for Interpretation 64: The rainbow flight

Measured for [Interpretation 64](../64-the-rainbow-flight.md) (issue #115) in headless Chromium with WebGL drawn in software (SwiftShader, a few frames a second; the flight keeps to its clock, so every check below was taken by the clock, not by frames), on branch `claude/pensive-tesla-beord9`, 2026-11-16. Not checked on a real iPad or phone, or in Safari: their speed, touch and sound.

## The flight check

`npm run flight-check` (tools/flight/, [measuring.md](../../agents/measuring.md#the-flight)), the flight's clock 4 times as fast: at every iPad and phone size, and the phone's insets, the run-up drew at the play break, "Keep playing" came when it ended, the whole flight drew after the last question and the rest card followed it; no problem and no page error. The 3D view filled the screen every time. The buttons: iPad, home and repeat 76 × 76, "Keep playing" 200 × 88 at the bottom right (918, 677 at 1180 × 820); phone, home and repeat 48 × 48, "Keep playing" 150 × 64 (121, 569 at 393 × 659; 121, 536 with the 34 px inset; 673, 182 at 852 × 283 with its 21 px inset); the rainbow bar 420 × 22 at the foot of an iPad, 252 × 16 on a phone upright.

---

## A real session on the built app

`npm run build`, served with `vite preview`, a fresh profile (Rex), every question answered by tapping keys (right or wrong): at 1180 × 820 (54 taps), 820 × 1180 (45) and 390 × 844 (47), the play break was the run-up, "Keep playing" came about 13 to 16 s after it began (the gallop, the stop and the line), the flight started at once after the last question and the rest card came 43 to 47 s later (screenshots slow the page), with the hatchling as before. No console error or warning at any size. The questions' first load (`index-*.js`, 280.5 kB, 74.9 kB gzipped) carries no Three.js; the flight's chunk (`flight-*.js`, 620.6 kB, 163.2 kB gzipped) is loaded with `import()` when a session starts.

---

## The Sky Tiger against the prototype's weak points

Looked at by eye against the owner's photo of the print, on a turntable of the tiger alone (`tools/flight/tiger.html`) and in stills of the flight at set moments of its clock (`tools/flight/harness.html?clock=manual`), at 1180 × 820 and 393 × 659:

- **The wings.** Each feather card is now bent across its width, and a gold arm runs along the wing's leading edge. On the rainbow the wings are held up and back in a V, as in the print; in flight each wing turns through the beat, so from behind, at the top of the stroke, the camera sees its feathers. Before: from behind at the top of the stroke, and from the side folded, a wing was a few thin gold spikes. After: a fan of feathers from every view looked at (behind, side, three-quarter, the top and bottom of the stroke). The coverts still read as stacked rows from straight behind with the wings raised.
- **The body.** About 12 % slimmer across, the waist tucked up under the belly, the legs 0.16 longer with the body raised to match, strong haunches tapering to slim hocks, smaller paws; the glasses wrap round the face, so a lens shows in profile.
- **The second rainbow in the leap.** It was the rainbow road seen from the side, a thin band at the lower left under the print's broad rainbow; the road now fades as the camera swings to the side. In the leap's frame only the broad rainbow shows.
- **A phone.** On a tall screen the camera comes closer (to about 2.8 units either side of the tiger) and follows it across almost fully. At 393 × 659 the flying tiger's wingspan is about two thirds of the screen's width (about half before), and it stays on the screen except for a moment at a hard turn near the edge.
- **The play break.** When the tiger stops, the camera comes round beside it, the end of the rainbow ahead.

---

## Five skies (issue #116)

Measured on branch `claude/pensive-tesla-beord9`, 2026-11-16, in the same headless Chromium with WebGL in software. Not checked on a real iPad or phone, or in Safari.

**What each sky costs to draw.** `renderer.info` at the busiest frame of the whole flight (the most of each over every frame from the run-up to the landing, the flight's clock moved on 200 ms a frame by `tools/flight/harness.html?clock=manual&finished=N`; the same at 1180 × 820, 390 × 844 and 820 × 1180; at 852 × 393 one more call and 240 more triangles for every sky alike, a wide screen having more of the course in view). The busiest frames are mid-flight, with the course's stars, rings and hoops in view.

| Sky | Draw calls | Triangles | Points | What the sky itself adds |
| --- | --- | --- | --- | --- |
| Cloud canyon | 122 | 114,774 | 2,190 | its walls: 1 call, 228 cloud sprites (456 triangles) |
| Aurora | 122 | 114,758 | 1,840 | its curtains: 1 call, 440 triangles; 75 % of the background stars |
| Comet shower | 122 | 114,462 | 1,986 | its tails: 1 call, 144 triangles; 6 heads as points; 85 % of the stars |
| Ringed planet | 122 | 114,320 | 4,310 | its planet: 1 call, 2 triangles (a disc shaded as a ball); 2,400 ring pieces as points; 80 % of the stars |
| Star whale | 121 | 114,318 | 3,880 | no call of its own: 1,900 points; 85 % of the stars |

Slice 1's sky, without the canyon's walls, drew 121 calls and 114,318 triangles at its busiest (the star whale's numbers: it adds no triangles). No sky draws more calls or triangles than the cloud canyon. Two draw more **points**: the ringed planet (+2,120) and the star whale (+1,690), every point a few pixels across, drawn in the glitter's one call (a sky's points share its buffer, after the glitter's own 700). The canyon's walls are 228 large see-through sprites, the most overdraw of any sky; which costs more on the iPad's GPU, the canyon's walls or the planet's points, was not measured (software WebGL says nothing about fill rate).

**What each sky adds to the flight's chunk.** The flight's chunk was 620.6 kB (163.2 kB gzipped) before this slice and is 632.6 kB (167.8 kB gzipped) after: 12 kB (4.6 kB gzipped). Each sky's own module, minified alone (Three.js and the flight's shared modules left out), raw and gzipped: cloud canyon 0.5 kB (0.4 kB), aurora 2.3 kB (1.2 kB), comet shower 2.5 kB (1.4 kB), ringed planet 2.2 kB (1.2 kB), star whale 1.9 kB (1.0 kB); the rest is the sky seam (`sky.ts`), the world taking a sky's colours and points, and the slice 1 review's fixes. The questions' first load grows by the sky's rule only (`index-*.js` 280.5 kB to 280.8 kB, 74.9 kB to 75.0 kB gzipped). No image, model or texture file is loaded.

**Clear of the way.** `src/flight/skies/skies.test.ts` builds each sky without drawing and plays it through the flying: no ring piece and no star of the whale (rolled any way it rolls) comes within 3 of where the tiger can be steered; no piece of the canyon's walls (as wide as twice its size) reaches within 3 of it across; no curtain of the aurora (with its sway and ripple) comes within it; a comet's tail flown through scatters sparks once a crossing. A comet starts again ahead once the tiger has passed it, so none is ever between the camera and the tiger.

**Looked at.** Stills of every sky at 1180 × 820 and 390 × 844 (the run-up, the play break's stop, the leap's side frame, the flying early, middle and late, the landing). The tiger, with its ink outline, read clearly against every sky: the domes are deep blue, blue-green or indigo rather than slice 1's near black, and what lies behind the tiger in flight is cloud (grey or blue-grey), curtain light (green and violet, high up), the planet (teal and violet) or points of pale light. The rainbow bar and the buttons stayed clear. Seen and changed on the way: the aurora was too faint (brighter, lower); the comets crossed too high in the run-up (now about the tiger's height); the planet was out of view while flying and its ring too near the way (moved ahead, the ring lower); the whale was out of view, and head-on it did not read as a whale (now across the way and further ahead), and its fins could have swung up into the way as it rolled (held within 25 of its length, its middle 32 below the flying height). Still weak (corrected after the review of slice 2, below): the whale seen from above and behind was a thin dotted band along the cloud tops at 1180 × 820 for the whole flight, and was not seen in flight at all at 390 × 844, so it did not read as a whale; the planet's ring, near edge-on, is a thin line of sparkles until it comes under the way; on a phone held upright the play break shows little of any sky (the rainbow fills the frame).

**Five sessions in a row.** `npm run flight-check -- --sizes 1180x820 --sessions 6`, one profile from no sessions finished, "keep going" on each rest card: the run-ups and flights went cloud canyon, aurora, comet shower, ringed planet, star whale, then cloud canyon again, each run-up's sky its flight's; every screen's checks passed (the buttons and the rainbow bar where slice 1 had them) and no page error. Its busiest frames matched the table above to the draw call, triangle and point.

---

## After the review of slice 2 (issue #116)

Measured on branch `claude/pensive-tesla-beord9`, 2026-11-16, in the same headless Chromium with WebGL in software, stills by the flight's manual clock (`tools/flight/harness.html?clock=manual`). Not checked on a real iPad or phone, or in Safari.

- **The star whale** now swims ahead of the tiger and above the way, seen from its side (Interpretation 64). In a series of stills through the run-up and the flying (the flight's clock at 3, 8, 11 to 23 every 2 s, 26, 29, 33 and 36.5 s) at 1180 × 820 and 390 × 844, it was on the screen in every frame of the flying at both sizes, above the tiger: a whale's outline in pale stars with a round head, a closed eye, a front flipper, a lilac belly and two tail flukes, about a third of the screen's width on the iPad and two thirds of it on the phone. In the run-up it comes into view at the top. `skies.test.ts` now holds it out of the way (its nearest star at least 3 above the highest the tiger can be steered), more than 30 ahead of the tiger, and whole on the screen at least a third of the screen's width for at least 70 % of the flying with the camera framed as on the iPad and on a phone upright. It is 900 stars (slice 2's: 1,900).
- **The comet shower.** A tail fades near the tiger and loses its white core there (within 2 to 7 units). In a series of stills every 0.5 s through the flying at 390 × 844, the two frames where a tail crossed behind the tiger (24.5 s and 25 s) show the wings, the tiger and the gold stars against a dim tail; before, the tail was white-hot right behind the wing.
- **The wings at the play break's stop and by the nest.** The box round the tiger on the screen (every third point of every part of it, projected; `tigerOnView` in flight.ts, read by the harness), at the stop (8 s after it) and by the nest (5.5 s into the landing): before, 820 × 1180 from x −265 to 839 at the stop and −36 to 578 by the nest; 390 × 844 from −81 to 367 and −11 to 283. After, at the stop: 1180 × 820 x 236 to 730, y 235 to 654; 820 × 1180 x 56 to 687, y 322 to 827; 744 × 1133 x 54 to 628; 390 × 844 x 37 to 323; 852 × 393 x 256 to 493, y 112 to 314. By the nest: 1180 × 820 x 378 to 601; 820 × 1180 x 173 to 462; 744 × 1133 x 156 to 421; 390 × 844 x 86 to 224; 852 × 393 x 338 to 447. By the nest both wings now show, either side of the head, at every size looked at. `npm run flight-check` now fails if the tiger at the stop comes within 8 px of the screen's edge.
- **The ringed planet on a phone held upright.** In stills at 390 × 844 (the clock at 4, 8, 12, 16, 20, 24, 30 and 35 s), the planet's banded disc is on the left of the screen, a third to half of it in view, from the run-up to about 24 s, and its ring passes under the way late in the flying; before, a sliver at the left edge in the run-up and early flying. At 1180 × 820 it is where it was (tested: it does not move at the iPad's shape).
- **The flight check** waits up to 45 s for a step (30 s before; CI run 125 timed out once at 30 s under software WebGL) and plays a screen again once when its only problems are waits that ran out.

