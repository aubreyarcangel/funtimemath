# Grade caps and depth stages instead of levels

Status: accepted. Amended 2026-11-11: a grade's number range follows Greg Tang's placement for that grade ([ADR 0010](0010-his-teaching-is-the-reference.md)). Amended 2026-11-12: grade 1 subtracts within 100, only as far as issue #12 needs; and, separately, grade 1 shifts a ten within 50, only as far as issue #11 part A needs.

## Context

The owner wants children to gain more mastery without levelling up far past their grade. The earlier project advanced children to bigger numbers by level, so a quick child climbed past grade.

## Decision

Each profile has a hard grade cap on number range, set by an adult. Progress is depth: each skill moves through the stages counters shown, blank frame, numerals only, missing part. Promotion to the next grade is an adult action, never automatic. The speed stage applies only within 5 (kindergarten) and within 10 (grade 1).

### Amendment, 2026-11-11

Owner decision: the games teach the way Greg Tang teaches (ADR 0010). Where he teaches a skill in a grade with a wider number range than the cap set here (in the shared material: subtracting within 100 in grade 1; seeing quantities past 20 in kindergarten), the cap for that grade widens to his placement when that skill is built, and [design.md §2](../design.md) records the new range. The rest of this decision stands: a cap per profile set by an adult, progress as depth through the stages, promotion by an adult only.

### Amendment, 2026-11-12: subtracting within 100 (issue #12)

Built under the amendment above: subtracting within 100 is the grade 1 skill it names (rules R81, R100). The grade 1 cap widens **only as far as this skill needs**: a start number from 21 to 99, not a multiple of ten, take away a single digit from 2 to 9 that is more than its ones, so every question crosses a ten (25 − 6, 52 − 5, 84 − 9), by taking to the ten first. Every number in such a question is at most 99; "within 100" means at most 100 (owner decision, recorded on the issue), so his 103 − 8 stays out. Nothing else widens under this amendment (shifting a ten has its own, below): no other subtraction past 20 (no take from ten or missing part within 100, which are later tickets; no two-digit take; no question that stays inside a ten, such as 27 − 4), and kindergarten is unchanged. [design.md §2](../design.md) and the glossary record the new range.

### Amendment, 2026-11-12: shifting a ten within 50 (issue #11 part A)

Built under the 2026-11-11 amendment: shifting a ten is a grade 1 skill in his material, "within 50" first (rules R85, R101). The owner accepted the plan on 2026-11-12. The grade 1 cap widens **only for this skill's questions** (the `shift-ten` fact): a number from 21 to 49, not a multiple of ten, seen as tens and ones (43 is 40 and 3) and then with a ten shifted to the ones (30 and 13). No number in such a question is larger than the number itself, so every number is at most 49. Nothing else widens: no other skill asks a number past 20 for this, shifting within 100 (past 49) is not built, and kindergarten is unchanged. [design.md §2](../design.md) records the range.

## Consequences

- No level numbers anywhere; "level", "rung", "ladder" are not used.
- A fast child runs out of new number range and gets deeper practice instead. That may feel limiting to the child; not decided yet how the hub handles a child who has mastered everything under the cap.
- The adult must remember to promote. The adult view needs to show when a grade is complete.
