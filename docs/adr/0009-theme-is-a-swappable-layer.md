# Theme is a swappable layer

Status: accepted. See also [ADR 0012](0012-the-rainbow-flight.md): the Sky Tiger of the flight is one hero for both profiles, outside the theme.

## Context

Creatures are dinosaurs (dragons since 2026-12-22, [Interpretation 73](../app/73-the-sky-crew.md)) for Rex and unicorns for Sparkle for now, and later games may use different creatures. The ten frame and counters must look identical in every game.

## Decision

The theme (creatures, art, world wrapper) is a layer separate from the maths and the skill model. The ten frame, counters and the tens/ones colours belong to the maths layer and do not change with theme.

## Consequences

- The skill model and game logic must not refer to specific creatures.
- Changing a child's creatures later does not touch progress; whether existing collections carry over is not decided yet.
- The theme boundary needs to be drawn when code starts.
