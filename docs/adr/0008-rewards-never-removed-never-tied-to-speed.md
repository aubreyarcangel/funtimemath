# Rewards are never removed and never tied to speed; only the mastery creature is tied to mastery

Status: accepted. Amended 2026-11-12: a celebration lasts as long as its maths needs, not under 2 seconds.

## Context

The audit found escalating rewards and visible drops in the earlier project. The children love the Rainbow Dragon game's creatures, eggs and nothing-ever-lost design.

## Decision

Nothing earned is ever visibly removed. Per right answer: a celebration under 2 seconds that restates the maths. Per finished session: an egg, whatever the score. Per skill passing its delayed checks: a rarer mastery creature, the only reward tied to mastery. No streak or speed multipliers; the reward economy does not escalate. Rewards come between questions, never during.

### Amendment, 2026-11-12

Owner decision, from watching a grade 1 child play Make-ten mover on the iPad: the card with the worked maths (12 − 6 = 6, its bond and two steps) was gone before she could take it in. "Under 2 seconds" was already not true with a long spoken line, which the celebration waited for. Now a celebration stays until its line has been said, heard or not (at least its estimated spoken length), then holds a moment longer, and the hold grows with how much maths the card shows (issue #33; the numbers are in [app.md](../app.md), "How long worked maths stays"). It lasts at least 1.8 seconds. The answer shown after a second miss follows the same rule. The rest of this decision stands; the length is set by the maths on screen, never by the child's speed or score.

## Consequences

- A slip changes the skill's state in the model but not the collection; the adult view shows the true state.
- The collection needs more than 12 creatures so eggs keep hatching something new for a while.
- Rewards cannot be used as a lever to push speed or volume.
