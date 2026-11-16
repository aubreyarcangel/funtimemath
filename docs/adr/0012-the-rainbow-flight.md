# The play break and the end of a session are a 3D flight with the Sky Tiger

Status: accepted (issue #115, slice 1 of "Rainbow Launch"; owner's decision, 2026-11-16, after trying the throwaway prototype: "It's great. Let's do it."). Amended 2026-11-16 for slice 2 (issue #116): a different sky each flight, below. Amended 2026-11-16 for slice 3 (issue #117): a constellation the child keeps from each flight, below. Amended 2026-11-16 (owner decision): a shape earned again in My sky shows one gold star, never one for each time, below. Amended 2026-11-16 (owner decision): My sky's moon button stays in the hub's top bar, below.

## Context

The children are less keen on these games than on the family's other games. The play break (creatures that drift, to tap) and the end of a session give them nothing to do. The owner chose "Rainbow Launch" from a pitch and tried a throwaway prototype of it on the iPad. The family's other game (asg2) already runs plain Three.js on the same iPad.

## Decision

- **The play break is the run-up.** At the midpoint the **Sky Tiger** gallops up a glowing rainbow, the end of it in sight, and stops before it, about 10 seconds. A spoken line says to finish the questions to take off; then the "Keep playing" button appears, as before.
- **The end of a session is the whole flight**, before the rest card, about 40 seconds: the run-up, the leap off the end of the rainbow, then about 30 seconds of flying by dragging a finger (stars to catch, star rings, clouds that burst, a boost hoop that loops the loop) until the rainbow's power runs out and the tiger glides down to a nest on the moon with the session's egg in it. Then the rest card, unchanged, hatches the egg.
- **Rules of the flight.** Its length is fixed: it does not depend on the score, first tries or speed, and every finished session gets the same flight. Nothing in it can be failed or lost, and no number is shown (no star count, no score); a bar of rainbow power that runs down is the only gauge. It ends by itself and cannot be replayed: there is no button to start it again; the only way to fly again is more maths. The child can leave from it as from a session; what the session earned was already kept when the last question was answered. When the page is hidden it pauses, sound too, and carries on when the page is seen again. A grown-up's try-out plays it too and saves nothing.
- **When it cannot be drawn, or motion is reduced, there is no flight.** With no WebGL, the 3D code not loaded (yet, or at all), the drawing context lost, or the viewer asking for reduced motion: the play break is the one built before (the creatures to tap, Interpretation 15) and the rest card follows the last question directly. The child never waits on a loading screen and never sees an error.
- **Three.js is the app's first runtime dependency**, from npm (`three`, the version asg2 runs), in a chunk of its own loaded with `import()` in the background once a session is under way. The picker, the hub and the questions load no 3D code. The app reaches the flight only through `AppDeps.flight` and the types in `src/flight/api.ts`, so its tests give a fake flight and never need WebGL.
- **The flight's rules are plain logic** (`src/flight/rules.ts`: its timeline, where the stars, rings, clouds and hoops are, what is caught, the power running down, the steering), tested apart from the drawing, which follows them (asg2's racer, `race-logic.ts` beside `scene.ts`, is the pattern).
- **The Sky Tiger is one hero for both profiles, outside the swappable theme** ([ADR 0009](0009-theme-is-a-swappable-layer.md)). It is drawn in code after a print the owner owns (a tiger with gold wings, a gold horn and gold sunglasses, rearing on a rainbow); no part of the print's image is in the app. Rex keeps his dinosaurs and Sparkle her unicorns everywhere else, the rest card's egg included.
- **The sky is one swappable thing.** Slice 2 (a different sky each flight, below) and slice 3 (a constellation the child keeps) are separate tickets; the sky is one object the drawing takes, so it can be swapped.

### Amendment, 2026-11-16: a different sky each flight (issue #116)

Owner, 2026-11-16, as part of Rainbow Launch: every session's flight shows something new.

- **Five skies**, in this order: cloud canyon (slice 1's sky, with tall cloud walls either side of the way), aurora, comet shower, ringed planet, star whale. The run-up, the leap, the steering, the course (its stars, rings, clouds and hoops, in the same places), the length and the landing on the moon are the same in all of them; only what is around the tiger changes.
- **Which sky** is plain logic (`src/flight/sky-rule.ts`, tested): the profile's count of finished sessions before this one, in order, round and round. The count is the one the skill model already keeps and saves (`sessionsFinished`); nothing new is stored. It takes nothing else, so it never depends on the score, first tries or speed ([ADR 0008](0008-rewards-never-removed-never-tied-to-speed.md)): no sky is rarer or better than another, and none is a prize. The play break's run-up shows the sky that the session's flight will go through.
- **A try-out** takes the skies in order from the first, counting only its own finished sessions (its throwaway collection's eggs), and saves nothing: the profile's count, and so its next sky, does not move.
- **Each sky keeps the way easy to see**: nothing in it near the colours of the tiger, the stars, the rings or the hoops (orange, gold, the rainbow) behind them, and nothing that hides the tiger. Nothing in a sky can be failed, and none shows a number.
- **Cost**: each sky is one module behind the sky seam, in the flight's chunk, drawn in code with no image or model file; none may cost more to draw than the first (draw calls and triangles at the busiest moment of the flight, in the flight's measurements).

### Amendment, 2026-11-16: a constellation the child keeps from each flight (issue #117)

Owner, 2026-11-16, as part of Rainbow Launch: the stars caught in a flight snap together into a constellation that stays in the child's own night sky.

- **One constellation for every finished session**, earned with its egg the moment the session's last question is answered: whatever the score, the first tries, the speed, and whatever was caught in the flight, or whether a flight could be drawn at all. It is part of the **collection** ([ADR 0008](0008-rewards-never-removed-never-tied-to-speed.md), amended), fed only by the engine's `sessionFinished` event, and never removed.
- **A fixed roster**, in a fixed order, as hatchlings come: at least 20 original shapes a child of five can name (`src/rewards/constellations.ts`, tested); the next is the first in the roster not yet had, and after the last the order starts again. No shape is rarer or better than another, and none is a prize for anything but finishing.
- **At the end of the flight**, as the tiger glides down to the moon, the stars fly out ahead of it and snap into the picture: the stars it caught and the stars it did not catch alike (it sweeps those up on the way), so the picture is always whole and never shows what was caught. The flight's chunk knows nothing of constellations: it tells the app, through `src/flight/api.ts`, when the glide begins and where the tiger is, and gives it the flight's own clock each frame; the app draws the picture over the 3D view in SVG. **Where no flight was seen to its end** (no WebGL, reduced motion, the flight not loaded, its drawing lost), the rest card shows the constellation instead. A flight left half way shows it nowhere until **My sky**: it was already kept.
- **My sky** is a screen of its own, opened from the hub, showing every constellation the profile has earned, the newest twinkling, with the Sky Tiger sitting in it. It is drawn in SVG and CSS like the hub, with no 3D and nothing from the flight's chunk, so it works where the flight cannot be drawn. It shows no number: a constellation earned more than once shows that by small stars beside it, one for each time (changed by the owner the same day: one star, never more; below). It cannot start or replay a flight. Where it opens from (a moon button on the hub's top bar, beside the repeat button) was the ticket's default; the owner approved it on 2026-11-16 (below).
- **A try-out** shows a constellation (from the first in the roster, counting its own sessions only) and saves nothing.
- **Stored**: the collection's save gains the list of constellation ids in the order earned, and nothing else (no date, no score); its version goes from 1 to 2. A version 1 save opens with every hatchling and mastery creature it had and no constellations: no flight was flown before this change on the children's iPad, which runs `main`.

### Amendment, 2026-11-16: one gold star for a shape earned again, never a row

Owner decision, 2026-11-16, after slice 3 (issue #117) was built: in **My sky**, a constellation earned more than once shows a single small gold star under it, and never more; one earned once shows none. Until then it had one star for each time it was earned, without limit (12 under each shape after about 300 sessions).

- **Why**: a row of stars that grows with every session is a tally a child can count and compare, and it grows with how much they play, which [ADR 0008](0008-rewards-never-removed-never-tied-to-speed.md) says rewards must not push ("Rewards cannot be used as a lever to push speed or volume"). One mark still shows that a shape was earned again; only the count goes.
- **Rejected**: a cap of a few stars (for example five). It still invites counting, then stops for no reason a child can see.
- **Unchanged**: what is stored (every earning stays in the collection's `constellations` list, in order, so the count could be drawn again later with no change to the data); which constellation comes next; the newest glowing and twinkling; the glide; the rest card; everything spoken.

### Amendment, 2026-11-16: the moon button stays in the hub's top bar

Owner decision, 2026-11-16, from stills of the hub: the button that opens **My sky** stays where slice 3 (issue #117) built it, in the hub's top bar beside the repeat button. It had been the ticket's default.

- **Why**: it keeps the middle of the hub for the game cards, so it does not compete with starting a game. The top bar is the same for both profiles and outside the theme, as the Sky Tiger is; a moon drawn into each world's scene would tie it to the theme and have to be drawn twice. It already fits at every iPad and phone size without moving anything else on the hub.
- **Risk, the owner's to revisit**: it is small and looks like a control, so a five-year-old may not find it. If the children do not find it unprompted after a few sessions, make it bigger or have the rest card point to it. This was judged from stills, not from watching a child.

- The egg, the hatchling and the mastery creature are unchanged ([ADR 0008](0008-rewards-never-removed-never-tied-to-speed.md)). The flight itself adds nothing to the collection and is not tied to score or speed, nor is which sky it goes through; the constellation comes from finishing the session (amended for issue #117, above).
- The design's rule "no animation plays on top of a question" stands: the flight plays between questions (the play break) and after them, never over one.
- The app's bundle grows by the flight's chunk, loaded only once a session is under way; a device that never gets it plays exactly as before.
- New spoken lines go through the voice catalogue; until they are recorded they use the device voice (ADR 0007).
- The measure keeps measuring the questions without the flight, so its runs stay comparable with `main`; the flight's screens get their own check ([measuring.md](../agents/measuring.md)).
