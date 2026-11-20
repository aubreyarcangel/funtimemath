# Greg Tang's teaching is the reference for how the games teach

Status: accepted (owner decision, 2026-11-11). Amended 2026-11-19: his teaching is the default, and a rule may differ from him where learning-science evidence supports it (see "Amendment, 2026-11-19"). The text above that section is the decision of 2026-11-11 and stands except where the amendment says otherwise.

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

## Amendment, 2026-11-19

### What changed

The owner's direction: "I want to make the best gameplay based off of learning science. If we can do something better than Greg Tang, then let's do it." After a research pass ([docs/research/](../research/README.md)) the owner agreed this principle:

- **His teaching is the default.** Where nothing below applies, the games follow him, as decided on 2026-11-11.
- **Evidence may overrule him.** A rule may differ from him where learning-science evidence supports the difference. The evidence is kept in `docs/research/`, cited from the rule in [rules.md](../teaching/rules.md), and labelled by how it was checked. A label is never made stronger than the research page gives it.
- **Silent or mixed evidence: follow him.** Where the evidence is silent or mixed, the rule follows him.
- **His material disagrees with itself: judgement.** Pick one side and hold it steady; the rule says it is judgement.
- **What is observed outranks both.** What is seen when the children play (**observed**, in the sense of [docs/teaching/README.md](../teaching/README.md)) can change any rule, with the owner's agreement, and outranks both his teaching and the research.

So the line "Where the games differ from his teaching, they change to match it" now reads: they change to match it unless a rule differs from him on one of the grounds above.

### Why

The owner wants the best gameplay, not only the most faithful. The 2026-11-19 material (his teacher guide, teaching tool and games) showed several rules resting on facts about him that were wrong, and the research pass found places where evidence speaks to a choice he makes. Most of that evidence is from older children or adults, and none was watched with these children, so it overrules him only where a page supports the direction.

### First decisions under it (2026-11-19)

The nine rules then under review (R10, R12, R15, R16, R20, R54, R117, R118, R135) were decided, and four wider rules added (R177 to R180): after a wrong answer show the model and let the child try again; answers stay untimed, with no clock or time penalty on a question; never block or penalise counting on; in kindergarten teach "five and some more" before flashing 6 to 10. Each rule states its basis and whether it differs from him. Where a game does not yet do what a rule now says, the work is listed in [docs/fidelity/](../fidelity/README.md).

### What does not change

- Everything else in this ADR and in [ADR 0005](0005-original-games-no-greg-tang-recreation.md): his names and titles, artwork, written text and the look of his screens are not reproduced, and his name stays out of the product.
- A difference from him is still written down with its reason, in the rule and in the game's teaching page, and the owner still agrees each one.
- The fidelity check is still run for each game; it now checks against the rule book as decided, including the rules that differ from him on purpose.

### Corrections to "What does not change" above

The 2026-11-19 material shows two lines of 2026-11-11 to be wrong as statements about him. Untimed answers now rest on the owner's rule and on the research ([R178](../teaching/rules.md)), not on "no conflict": his games run clocks and time penalties and his guide allows timing at the fluency stage (rules Q23). He is not wholly silent on rewards and covers: his lesson games show a star count, and his guide suggests covering the concrete model (rules Q16). Delayed checks, covers, the voice gate, rewards and the hub still stay as designed.
