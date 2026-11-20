# Rewards are never removed and never tied to speed; only the mastery creature is tied to mastery

Status: accepted. Amended 2026-11-12: a celebration lasts as long as its maths needs, not under 2 seconds. See also [ADR 0012](0012-the-rainbow-flight.md) (2026-11-16): the play break and the end of a session became a flight with the Sky Tiger; the egg and the mastery creature are unchanged, and the flight is not tied to score or speed. Amended 2026-11-16 (issue #117): the collection also holds a constellation per finished session, below. Amended 2026-11-16 (owner decision): in My sky a constellation earned again shows one small gold star, never one for each time, so no tally grows with how much a child plays ("Rewards cannot be used as a lever to push speed or volume", below); recorded in [ADR 0012](0012-the-rainbow-flight.md).

## Context

The audit found escalating rewards and visible drops in the earlier project. The children love the Rainbow Dragon game's creatures, eggs and nothing-ever-lost design.

## Decision

Nothing earned is ever visibly removed. Per right answer: a celebration under 2 seconds that restates the maths. Per finished session: an egg, whatever the score. Per skill passing its delayed checks: a rarer mastery creature, the only reward tied to mastery. No streak or speed multipliers; the reward economy does not escalate. Rewards come between questions, never during.

### Amendment, 2026-11-12

Owner decision, from watching a grade 1 child play Make-ten mover on the iPad: the card with the worked maths (12 − 6 = 6, its bond and two steps) was gone before she could take it in. "Under 2 seconds" was already not true with a long spoken line, which the celebration waited for. Now a celebration stays until its line has been said, heard or not (at least its estimated spoken length), then holds a moment longer, and the hold grows with how much maths the card shows (issue #33; the numbers are in [app.md](../app.md), "How long worked maths stays"). The answer shown after a second miss follows the same rule. The rest of this decision stands; the length is set by the maths on screen, never by the child's speed or score.

### Amendment, 2026-11-16: constellations (issue #117)

Owner, 2026-11-16, as part of Rainbow Launch ([ADR 0012](0012-the-rainbow-flight.md), amended): per finished session, with its egg, a **constellation**, whatever the score, the first tries, the speed or what was caught in the flight. It comes from a fixed roster in a fixed order, as hatchlings do, goes round again after the last, and is kept in the collection for good. It does not escalate: every one is one picture of the same kind, and none is rarer. The child sees them all in **My sky**, which shows no number; a constellation earned again is shown by a small star beside it, not a count (one star however many times, owner, 2026-11-16: [ADR 0012](0012-the-rainbow-flight.md)).

## Consequences

- A slip changes the skill's state in the model but not the collection; the adult view shows the true state.
- The collection needs more than 12 creatures so eggs keep hatching something new for a while.
- Rewards cannot be used as a lever to push speed or volume.
