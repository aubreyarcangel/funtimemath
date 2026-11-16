# The play break and the end of a session are a 3D flight with the Sky Tiger

Status: accepted (issue #115, slice 1 of "Rainbow Launch"; owner's decision, 2026-11-16, after trying the throwaway prototype: "It's great. Let's do it."). Amended 2026-11-16 for slice 2 (issue #116): a different sky each flight, below.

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

- The egg, the hatchling, the mastery creature and the collection are unchanged ([ADR 0008](0008-rewards-never-removed-never-tied-to-speed.md)); the flight adds nothing to the collection and is not tied to score or speed, nor is which sky it goes through.
- The design's rule "no animation plays on top of a question" stands: the flight plays between questions (the play break) and after them, never over one.
- The app's bundle grows by the flight's chunk, loaded only once a session is under way; a device that never gets it plays exactly as before.
- New spoken lines go through the voice catalogue; until they are recorded they use the device voice (ADR 0007).
- The measure keeps measuring the questions without the flight, so its runs stay comparable with `main`; the flight's screens get their own check ([measuring.md](../agents/measuring.md)).
