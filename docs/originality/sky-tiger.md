# The rainbow flight and the Sky Tiger

Not a game: the play break and the end of a session, built for issue #115 ([ADR 0012](../adr/0012-the-rainbow-flight.md), [app.md](../app/64-the-rainbow-flight.md), Interpretation 64). Checked on 2026-11-16.

## What it follows

Nothing of the reference teacher's. The flight teaches nothing: it asks no question, shows no number and no maths picture, and nothing in it is scored. No game's teaching, picture, wording or play changed. His games and tools, as far as the material under `reference/greg-tang/` shows (the worksheets, the transcripts and the screenshots of four online games, read for the game pages), have no flying, no 3D view, no tiger and no reward scene, so there is nothing of his to follow or to keep apart from.

## The four things

| | Verdict | How it was checked |
| --- | --- | --- |
| Names and titles | **not reproduced** | The new words are "Sky Tiger", "flight" and "run-up", and in the code "Rainbow Launch". None appears in the worksheets, transcripts or game screenshots under `reference/greg-tang/`. |
| Artwork and characters | **not reproduced** | Every shape is built in code from spheres, tubes swept along curves, flat feather cards and canvas paint (`src/flight/`); no image file is loaded, and nothing was traced or taken from anywhere. His games have no characters or creatures. |
| Written text | **not reproduced** | Two new spoken lines, "Finish the questions to take off!" and "Drag your finger to fly!", written for this branch. The flight shows no written words. |
| Look of the screens | **not reproduced** | A full-screen 3D sky with a rainbow; his screens (flat panels, grey key discs, a notebook page) have nothing like it. |

## The print the Sky Tiger is drawn after

The owner owns a screen print of a tiger with gold wings, a gold unicorn horn and gold sunglasses, rearing on a rainbow among grey clouds on a black, speckled sky (signed by its artist). The owner asked for the hero to look as much like it as it can, for the family's own use. What is taken from it is the idea and its parts, drawn again in 3D in code: an orange tiger with black stripes and a cream belly, gold feathered wings, a gold spiral horn, flat gold sunglasses, an ink outline and a grainy, printed look, and the rearing leap off a rainbow, framed from the side for a moment. **No part of the print's image is in the app**: the photo of it was looked at while building and is not in the repository, the build or the deployed site, and nothing was traced or sampled from it (its colours were matched by eye). The artist's name is not in the product.

## The site's icons and link preview

Added 2026-11-27, at the owner's request. The browser-tab icon, the iPad home-screen icon and the link-preview picture (`public/favicon-32.png`, `public/apple-touch-icon.png`, and until 2026-12-27 `public/og-image.png`) are screenshots of the app's own code-drawn Sky Tiger, taken from `tools/flight/tiger.html` by `tools/favicon/favicon.js`: its head and horn for the icons, the whole tiger rearing for that first preview. They are not the print or a photo of it, and nothing was traced from it, as above. They replace the ten-frame tile icon (#100).

The link preview was drawn again on 2026-12-27, at the owner's request, to show the game as well as the tiger (`public/og-image.jpg`, in place of `og-image.png`). The owner chose it from four. It is the app's own Sky Tiger, flying toward the places of the nine games as their hub tiles draw them (`src/theme/dinosaurs-places.ts`, `src/theme/unicorns-places.ts`), with the headline "Nine games. One tiger.", written for it. No game's name is in it. The headline is set in Nunito (SIL Open Font License, kept with the tool in `tools/favicon/font/`); the font is not in the app.

## The five skies (issue #116)

Added 2026-11-16 ([ADR 0012](../adr/0012-the-rainbow-flight.md), amended; [app.md](../app/64-the-rainbow-flight.md), Interpretation 64). Each flight goes through one of five skies: cloud canyon, aurora, comet shower, ringed planet, star whale.

- **What they follow.** Nothing of the reference teacher's, as above: they teach nothing, and his material has no skies, space or creatures to follow. Nothing of the owner's print either, beyond the first sky, which is slice 1's.
- **Names.** "Cloud canyon", "aurora", "comet shower", "ringed planet" and "star whale" are plain descriptions, used in the code and the records; the child sees and hears no name for a sky. None of the five words is in the transcripts under `reference/greg-tang/` (searched as text) or among the puzzle and game names listed in the [README](README.md); the worksheet pages and game screenshots were not looked at again for this.
- **Artwork.** Every sky is the repository's own drawing, made in code for this branch (`src/flight/skies/`): cloud sprites from slice 1's own painted cloud for the canyon's walls; ribbons of light shaded in a shader for the aurora; comet heads and tails as shaded strips; a banded sphere and points of light for the planet and its ring; points of light placed on a whale shape built from a few curves for the star whale. No image, model or texture file is loaded, and nothing was traced, sampled or copied from a game, film, book or picture; none was looked at while building. Aurorae, comets and ringed planets are things in the real sky, drawn here in the flight's own style; a whale in the stars is a common idea, and this one is drawn from a body, fins and a tail laid out in code, after no named work.
- **Text.** No new written or spoken words.
- **Look of the screens.** The same as slice 1's: a full-screen 3D sky behind the top bar.

## A new course each session, a big moment in each sky, and a play break to play

Added 2026-11-27 ([ADR 0012](../adr/0012-the-rainbow-flight.md), amended; [Interpretation 68](../app/68-a-new-flight-each-session.md)).

- **What they follow.** Nothing of the reference teacher's, as above. The course, the moments and the hops teach nothing, and they ask no question and show no number. His material has no flying, hopping or courses to follow.
- **Names.** "Course", "big moment", "hop", "falls", "arches", "great comet", "rings of moons" and "spray" are plain descriptions, used in the code and the records. The child sees and hears no name for any of them.
- **Artwork.** All of it is the repository's own drawing, made in code (`src/flight/skies/`, `src/flight/flight.ts`): points of light for the falls, the moons and the spray, rings of light shaded in the aurora's own shader, one more strip of the comet tails' mesh, and the course's own stars over the rainbow. No image, model or texture file was loaded, and no game, film, book or picture was looked at, traced or copied while building. Galloping and hopping to catch things in the air, and flying through arches, are common to many games; neither the layout nor the look follows any named work.
- **Text.** No new written or spoken words. The drawn finger that shows to tap is the flight's own drawn finger.
- **Look of the screens.** The same as slice 1's: a full-screen 3D sky behind the top bar.

## The tiger's other acts

Added 2026-12-27 ([ADR 0012](../adr/0012-the-rainbow-flight.md), amended; [Interpretation 82](../app/82-the-tigers-acts.md)).

- **What they follow.** Nothing of the reference teacher's, as above: the acts teach nothing, ask no question and show no number. Dot to dots, things hiding in clouds and tapping out a dance are common, old ideas; none of the three follows a named work.
- **Names.** "Star tracks", "Cloud pounce" and "Moon dance" are used in the code and the records only; the child sees and hears no name for an act. The transcripts under `reference/greg-tang/` were searched as text: none of the three names is in them. The worksheet pages and game screenshots were not looked at again for this.
- **Artwork.** The repository's own drawing, made in code (`src/flight/acts/`), from the flight's own tiger, clouds, stars, moon and skies, and five line drawings on the dance's stones (`moon-dance.ts`) drawn for this. No image, model, texture or sound file is loaded; nothing was traced or copied, and no game, film, book or picture was looked at while building.
- **Sound.** The dance's five notes are single tones of a five-note scale, played as the child taps them; there is no tune.
- **Text.** No written words. Five new spoken lines, written for this branch: "Finish the questions to see what the tiger does next!", "Slide your finger to the glowing star!", "Stars are hiding! Tap a cloud to pounce!", "Tap the stones to make a dance!" and "Now watch your dance!".
- **Look of the screens.** As slice 1's: a full-screen 3D sky behind the top bar.

## What it could not cover

- The same limits as the game pages ([README](README.md), "What it could not cover").
- Whether a drawing in 3D after a print needs the artist's permission for a family app is a question for the owner, not one this check can settle; the app is private to the family and sold nowhere.
