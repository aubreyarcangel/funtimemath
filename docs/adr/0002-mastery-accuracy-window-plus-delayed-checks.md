# Mastery is an accuracy window plus delayed checks on calendar days

Status: accepted. Clarified 2026-11-20: what "unhelped" means for a delayed check (see "Clarification, 2026-11-20"). The decision stands as written; the clarification says what one of its words means.

## Context

The earlier project let a 3-in-a-row streak advance a child, so a 70% or even 50% child could climb. Nothing re-checked old skills, and spacing was counted in questions, not days.

## Decision

A skill stage passes two gates. First, at least 9 of the last 10 first-try answers correct, with no streak rule. Second, short silent unhelped delayed checks on later calendar days at roughly 1, 3 and 7 days. A skill is mastered only after all three; a failed check sends it back to practice. The numbers 9 of 10 and 1/3/7 days are design judgement, not research findings, and are starting values to tune by watching the children.

### Clarification, 2026-11-20

Owner decision, 2026-11-20 ([rules](../teaching/rules.md) R117 and R177). "Unhelped" means no help before the answer is recorded: no hint, no "look again" and no second try. Once a delayed check's answer is recorded, showing the model after a miss is allowed (for a flash, the picture); the miss stands and counts as a failed check, as above. A placement question is unchanged: nothing is shown after a miss. Nothing else in this decision changes: the two gates, the 9 of 10 window and the 1, 3 and 7 day checks stay as they are. Evidence for the model after a recorded miss: in adults learning word pairs, the correct answer shown after a missed test item beat no feedback and a bare "correct/incorrect" on a final test one week later (Pashler and others 2005, full text read; [research](../research/feedback-after-wrong-answer.md), F1). The page's short answer rates the principle (showing the answer or a model rather than "wrong") moderate for adults and older children and weak for 5 to 7 year olds; F1 itself rates its transfer to 5 to 7 year olds "partial". It is not arithmetic and not children, so that it carries to a child's delayed check is judgement. The games do not show the model after a missed check yet ([docs/fidelity/](../fidelity/README.md), changes 16 and 24).

## Consequences

- Mastery takes at least a week of calendar time, whatever the speed of play.
- The model must store dates and work in calendar days, and the checks must be woven into sessions without telling the child.
- Tuning the numbers must not change the shape (window plus calendar-day checks) without a new ADR.
