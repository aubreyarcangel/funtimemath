# Mastery is an accuracy window plus delayed checks on calendar days

Status: accepted

## Context

The earlier project let a 3-in-a-row streak advance a child, so a 70% or even 50% child could climb. Nothing re-checked old skills, and spacing was counted in questions, not days.

## Decision

A skill stage passes two gates. First, at least 9 of the last 10 first-try answers correct, with no streak rule. Second, short silent unhelped delayed checks on later calendar days at roughly 1, 3 and 7 days. A skill is mastered only after all three; a failed check sends it back to practice. The numbers 9 of 10 and 1/3/7 days are design judgement, not research findings, and are starting values to tune by watching the children.

## Consequences

- Mastery takes at least a week of calendar time, whatever the speed of play.
- The model must store dates and work in calendar days, and the checks must be woven into sessions without telling the child.
- Tuning the numbers must not change the shape (window plus calendar-day checks) without a new ADR.
