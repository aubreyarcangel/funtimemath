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
