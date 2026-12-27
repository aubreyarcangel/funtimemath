# A grown-up sets the starting point and the pace; the checks still decide mastery

Status: accepted (owner, 2026-12-27). Decided, not built yet.

## Context

A child ahead of the app's order gets bored: a simulated grade 1 child who answers everything right spends most of the first sessions on kindergarten questions, and a grade 2 child would first get four questions on every earlier skill (39 skills now, 156 questions; [ADR 0001](0001-grade-caps-and-depth-stages.md), placement decision of 2026-11-21). A grown-up often knows what the child can do already.

## Decision

1. **Created profiles.** A grown-up creates each profile and picks its starting grade. A new device starts with creating the first one. Profiles already on a device keep all their progress.
2. **The grown-up's word is taken.** A profile that starts at a grade has the earlier grades' skills **marked known**, with no placement questions. This replaces the placement decision of 2026-11-21.
3. **Moving ahead, both ways.** A grown-up can mark a single skill as known, or move the child up a whole grade. Either can be undone.
4. **Faster pace, a setting per profile, off by default.** With it on, a new skill opens with 4 **opening questions**. With 3 or more right the child skips the practice stages, and the skills that build on it can open at once. The three delayed checks still have to pass before the skill is mastered, and a missed check sends it back to its first stage. With it off, everything works as before.
5. **Grade 2 opens when nine skills are built**: his units 1 and 3 to 100, in the [grade 2 skill map](../teaching/grade-2-skill-map.md)'s order. This replaces opening it with its first skill (issue #129, decision 4).

## Considered options

- Four placement questions on every earlier skill (as before), or one mixed check of about 12: both put easy questions before the work that fits.
- A faster pace for every child: the owner wanted it to be the grown-up's choice, so it cannot weaken mastery unasked.

## Consequences

- Marked known is not **mastered**: no check has passed. The progress screen shows the two apart.
- [ADR 0002](0002-mastery-accuracy-window-plus-delayed-checks.md)'s mastery rule is unchanged. A faster pace changes only how a child reaches the checks.
