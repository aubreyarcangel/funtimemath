# The constellations and My sky

Not a game: the constellation a child keeps from each finished session, and My sky, where they are shown, built for issue #117 ([ADR 0012](../adr/0012-the-rainbow-flight.md) and [ADR 0008](../adr/0008-rewards-never-removed-never-tied-to-speed.md), both amended; [app.md](../app/65-a-constellation-from-each-flight.md), Interpretation 65). Checked on 2026-11-16.

## What it follows

Nothing of the reference teacher's. A constellation teaches nothing: it asks no question and shows no number or maths picture, and My sky has nothing to answer. His material under `reference/greg-tang/` (the worksheets, the transcripts and the screenshots of four online games, read for the game pages) has no stars, skies or collections to follow or keep apart from.

## The four things

| | Verdict | How it was checked |
| --- | --- | --- |
| Names and titles | **not reproduced** | The new words are "constellation", "My sky", the first 24 shapes' plain names (below) and, since 2026-12-27, those in the last section. "My sky" and "constellation" are not in the transcripts under `reference/greg-tang/` (searched as text), nor among the puzzle and game names listed in the [README](README.md). |
| Artwork and characters | **not reproduced** | Each shape is a list of points in a square, joined by straight lines, written for this branch in [constellations.ts](../../src/rewards/constellations.ts); the Sky Tiger in My sky is drawn in code as flat SVG shapes after the owner's print, as the 3D one is ([sky-tiger.md](sky-tiger.md)). No image file is loaded and nothing was traced. |
| Written text | **not reproduced** | Three new spoken lines, "Your stars made a ...!", "Your night sky!" and "Finish a game, and your stars will shine here!", written for this branch. The screens show no written words but the name tag. |
| Look of the screens | **not reproduced** | A night sky with star pictures (in a grid until 2026-12-27, since then in six drawn places); his screens (flat panels, grey key discs, a notebook page) have nothing like it. |

## The shapes are the repo's own

The roster, in order: crown, rocket, kite, paw print, sailing boat, fish, house, flower, cat, butterfly, balloon, snail, tree, cupcake, duck, key, bell, mushroom, car, heart, sun, turtle, bunny, snowman. Each is drawn as a child draws the thing (a crown of three points on a band, a rocket with fins and a flame, a house with a door), never as a pattern of real stars.

- **No real constellation's figure.** The shapes were not taken from any star chart, and none follows the stick figure of a constellation or asterism with the same or a near name. Checked by the builder against the usual figures of those that come nearest, from memory, not against a chart: Corona Borealis (an open arc of seven stars; the crown here is a closed band with three points), Sagitta (four stars in a line with a fork; there is no arrow here), Delphinus (a small four-star diamond with a one-star tail; the kite here has cross struts and a three-star tail), Pisces (two fish on long cords from one knot; the fish here is one closed body with a tail), Argo Navis and its parts Carina, Puppis and Vela (a large irregular ship; the boat here is a hull, a mast and two triangle sails), Crater (a cup on a stem; there is no cup), the Teapot asterism in Sagittarius (left out of the roster for that reason: a teapot was dropped), the Big Dipper (a saucepan of seven stars; nothing here has that shape), Triangulum and Crux (a plain triangle and cross; neither is a shape here), Lepus (a hare of loose stars; the bunny here is a face with two long ears). The names "crown", "fish" and "boat" are ordinary words that real constellations also translate to; only the names coincide.
- **No named game's or film's.** None is a character, logo or shape from a game, film or book: they are plain objects, animals and foods. Checked by the builder against what it knows; the check did not search the web, trademark records or app stores, as for every page here ([README](README.md#what-it-could-not-cover)).

## The sky places and the 36 shapes added on 2026-12-27

For [Interpretation 79](../app/79-the-sky-places.md). Same four verdicts, checked the same way: **not reproduced**.

- **The shapes**, in order: penguin, planet, whale, present, owl, robot, ladybug, train, octopus, ice cream, snowflake, flying saucer, bee, dog, crab, drum, igloo, moon, hedgehog, umbrella, starfish, party hat, bear, astronaut, acorn, bicycle, seahorse, cocoa mug, comet, lollipop, sled, telescope, shell, mitten, satellite, mountain. Points written for this branch; nothing traced.
- **No real constellation's figure**, checked by the builder from memory against those with the same or a near name: Cetus (a whale of scattered stars with a ringed head; the whale here is a closed body with a spout), Cancer (a small upside-down Y; the crab here has a shell, two claws and legs), Ursa Major and Minor (walking bears round a saucepan; the bear here is a face), Canis Major and Minor (a standing dog and a line of two stars; the dog here is a face with drooping ears), Telescopium (a few faint stars; the telescope here is a tube on three legs) and Mensa, the Table Mountain (a faint four-star box; the mountain here is two peaks with snow). A dolphin, a cup and a teapot were left out for coming too near.
- **No named game's or film's**: plain animals, things and foods. The owl, robot, astronaut and flying saucer were looked at for likeness to a known character by the builder, from what it knows; no search was made.
- **New words**: the six places' names ("The star sea", "The star garden", "Star town", "The star party", "The star snow", "Far, far space") and what 20 pairs say when they meet, such as "The cat is the king!" ([catalogue.ts](../../src/voice/catalogue.ts)). Written for this branch.
- **The six lands** are drawn in code as flat SVG shapes in [sky-places.ts](../../src/app/sky-places.ts).
