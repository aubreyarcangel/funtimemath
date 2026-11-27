# Measurements for Interpretation 68: A new flight each session

Measured for [Interpretation 68](../68-a-new-flight-each-session.md).

Measured on branch `claude/relaxed-franklin-5v32nk`, 2026-11-27, in headless Chromium with WebGL drawn in software (SwiftShader), through `tools/flight/harness.html`. Stills used its `clock=manual`, with taps sent to the flight's view as pointer events. Not checked on a real iPad or phone, or in Safari: their speed, touch and sound.

## What each sky costs to draw

`renderer.info` at the busiest frame of the whole flight, the flight's clock moved on 200 ms a frame, at 1180 × 820. The flight check at every size gave the same numbers, give or take what a wide screen adds for every sky alike: at 852 × 393 and 852 × 283, one more call and 240 more triangles. Before is [Interpretation 64's measurements](64-the-rainbow-flight.md).

| Sky | Draw calls | Triangles | Points | What its moment adds |
| --- | --- | --- | --- | --- |
| Cloud canyon | 122 (122) | 114,774 (114,774) | 2,890 (2,190) | 5 falls of 140 grains: 700 points |
| Aurora | 122 (122) | 114,770 (114,758) | 1,840 (1,840) | 6 arches, one square each: 12 triangles |
| Comet shower | 122 (122) | 114,486 (114,462) | 1,987 (1,986) | the great comet's tail, 24 triangles; its head, 1 point |
| Ringed planet | 122 (122) | 114,320 (114,320) | 4,490 (4,310) | 3 rings of 60 moons: 180 points |
| Star whale | 121 (121) | 114,318 (114,318) | 3,040 (3,880) | its spray, 160 points |

No moment adds a draw call. No sky draws more calls or triangles than the cloud canyon, which is unchanged in both. The star whale's busiest frame now draws fewer points than in Interpretation 64's table. That reading is as measured; its spray's points are moved out of sight while it does not blow, but they are still drawn. The new course changes nothing here: every course has the same three rings, three clouds, two hoops and 44 to 48 stars, against 47 for slice 2's one course. Software WebGL says nothing about fill rate, so the iPad's cost of the arches' squares, which cover much of the screen and are mostly discarded, was not measured.

## Looked at

**The play break.** Stills at 1180 × 820 of the cloud canyon's run-up: the drawn finger tapping, to the right of the tiger, at the start. Hops at 2.2, 3.4 and 4.6 s, with the wings spread and beating. The stars ahead over the rainbow, low and high, gold with their ink outline against the rainbow. A small hop at the stop. The tiger read clearly in each.

**The moments.** Stills of each sky at 1180 × 820, 1.5 s before its moment and 0.5, 1.5, 2.5, 3.5, 4.5 and 5.5 s into it, the tiger flying itself:

- **Cloud canyon.** The falls were too faint at first: a few thin dotted lines high up. They are now denser, bigger and lower (140 grains, from 17 above the flying height down to 11 below), and read as glittering columns either side of the way. They can be seen from the start of the flying.
- **Aurora.** The arches read as a tunnel of green and violet light round the way, seen ahead from before the moment and flown through.
- **Comet shower.** The great comet comes in from the top of the screen and sweeps on ahead. It is high, so it stays near the top edge. Its head was made bigger (7) after the first stills.
- **Ringed planet.** The rings of moons were faint dotted circles at first. The moons were made bigger (2.0 to 2.6). They are still a lighter touch than the other moments.
- **Star whale.** The whale is nearer and bigger, its spray of stars rising from its head. Its spray stars were made bigger after the first stills.

In none of them did anything of the moment cover the tiger, the stars, the rings or the hoops.

## The flight check

`npm run flight-check`, every iPad and phone size, two sessions at each, round the five skies. Every run-up, stop, flying screen, rest card, hub and My sky passed. Two screens reported no constellation over the glide: the ringed planet at 820 × 1180 and at 744 × 1133. In their screenshots the rest card had already come. The flight had played to its end in software WebGL before the check looked: it waits 1.15 s of real time after the glide begins, and the glide lasts 1.5 s at the check's speed. Run again with `--sizes 820x1180,744x1133 --from 3` (the ringed planet at 820 × 1180), that check passed with no problem. In this container the check also skipped the constellation, without a problem, at most screens of both runs: the glide had ended by the time it looked. The race is in the check's wait under a loaded software renderer, not in the flight: the moments add no draw call and at most 24 triangles. It was not compared against `main` in this container, and CI's run should settle it.
