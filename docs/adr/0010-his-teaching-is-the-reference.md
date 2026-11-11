# Greg Tang's teaching is the reference for how the games teach

Status: accepted (owner decision, 2026-11-11)

## Context

The games were designed from a short list of points taken from Greg Tang's public teaching ([design.md §8](../design.md)). The specifics (pictures, wording, the order of methods, which questions come first) were designed here and never compared with what he teaches.

On 2026-11-11 the owner shared workshop transcripts and worksheets (`reference/greg-tang/`) and a fidelity check was run ([docs/fidelity/](../fidelity/README.md)). It found the foundations match and several specifics differ, most of them by accident, not by decision.

The owner's direction: "The main objective here is to really lean on how Tang teaches because his methods are tried and true. If you need to change ADRs, change the ADRs but I don't want to deviate from how he teaches."

## Decision

How he teaches is the reference for how every game teaches: the sequence of skills, the order and number of methods, the models (concrete, pictorial, abstract), the notation and the words said to the child.

- Where the games differ from his teaching, they change to match it.
- A difference may stay only if it is written down as a deliberate choice, with the reason, in the game's teaching page, and the owner has agreed to it.
- Standard notation that he uses is used the way he uses it: the ten frame in rows, the number bond with its total and parts joined, expanded form, horizontal equations. These are generic teaching tools ([ADR 0005](0005-original-games-no-greg-tang-recreation.md)).
- Where his teaching needs a wider number range than a grade cap allows, the cap follows his grade placement ([ADR 0001](0001-grade-caps-and-depth-stages.md), amended). Progress is still depth within the grade; promotion to the next grade is still an adult action.
- Where the shared material is silent or unclear, the choice is labelled **judgement** and is revisited when more material is shared.

What does not change:

- His named puzzles, worksheet page layouts and brand are still not recreated, and his name stays out of the product (ADR 0005). Teaching the way he teaches is not the same as copying his puzzles.
- Answers stay untimed. He says never to rush a learner, so there is no conflict.
- Things he does not speak about (delayed checks, covers, the voice gate, rewards, the hub) stay as designed.

## Consequences

- Every game's teaching page gains a section that says, point by point, what it takes from his teaching and where in the reference material that is, and lists any deliberate difference.
- A fidelity check against the reference material is run for each new game before it is built and again when it is built, and recorded in `docs/fidelity/`. A game with an unrecorded difference does not merge to `main`.
- The differences found on 2026-11-11 are work to do, in the order given in [docs/fidelity/README.md](../fidelity/README.md).
- More of his material makes the check stronger. The first check rests on five workshops for adults and one week of each puzzle pack.
