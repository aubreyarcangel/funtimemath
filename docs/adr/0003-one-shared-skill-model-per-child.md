# One shared skill model per child across all games

Status: accepted

## Context

In the earlier project each game kept its own progress, so a child could meet numerals in one game before showing the quantities in another, and make-ten was saved five separate ways.

## Decision

Each profile has one skill model. Games are views onto its skills and ask it what to present. The model enforces order, for example numerals-only play for a skill only after the child has shown it with quantities on screen.

## Consequences

- The skill model is built first, as pure tested logic with no UI.
- A new game must map onto existing skills or add skills to the model; it cannot keep private progress.
- The model's interface becomes a stable seam that every game depends on.
