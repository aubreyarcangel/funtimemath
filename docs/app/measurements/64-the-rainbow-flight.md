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

**Looked at.** Stills of every sky at 1180 × 820 and 390 × 844 (the run-up, the play break's stop, the leap's side frame, the flying early, middle and late, the landing). The tiger, with its ink outline, read clearly against every sky: the domes are deep blue, blue-green or indigo rather than slice 1's near black, and what lies behind the tiger in flight is cloud (grey or blue-grey), curtain light (green and violet, high up), the planet (teal and violet) or points of pale light. The rainbow bar and the buttons stayed clear. Seen and changed on the way: the aurora was too faint (brighter, lower); the comets crossed too high in the run-up (now about the tiger's height); the planet was out of view while flying and its ring too near the way (moved ahead, the ring lower); the whale was out of view, and head-on it did not read as a whale (now across the way and further ahead), and its fins could have swung up into the way as it rolled (held within 25 of its length, its middle 32 below the flying height). Still weak: the whale seen from above and behind is a long, flattish shape of points that reads as a whale only by its flukes and outline; the planet's ring, near edge-on, is a thin line of sparkles until it comes under the way; on a phone held upright the play break shows little of any sky (the rainbow fills the frame).

**Five sessions in a row.** `npm run flight-check -- --sizes 1180x820 --sessions 6`, one profile from no sessions finished, "keep going" on each rest card: the run-ups and flights went cloud canyon, aurora, comet shower, ringed planet, star whale, then cloud canyon again, each run-up's sky its flight's; every screen's checks passed (the buttons and the rainbow bar where slice 1 had them) and no page error. Its busiest frames matched the table above to the draw call, triangle and point.
