# Grade caps and depth stages instead of levels

Status: accepted. Amended 2026-11-11: a grade's number range follows Greg Tang's placement for that grade ([ADR 0010](0010-his-teaching-is-the-reference.md)). Amended 2026-11-12: grade 1 subtracts within 100, only as far as issue #12 needs; and, separately, grade 1 shifts a ten within 50, only as far as issue #11 part A needs. Amended 2026-11-21: a third grade, grade 2 (the owner's wish on issue #124), whose cap widens skill by skill; within 100 agreed, within 1,000 not yet. Amended 2026-12-27: grade 2's first nine skills, within 100.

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

### Amendment, 2026-11-21: a third grade, grade 2 (issue #124)

The third grade comes from the owner's wish recorded on issue #124: the owner wants the 7-year-old (Sparkle, grade 1) "to be able to move up to grade 2 work once grade 1 is complete" (owner, 2026-11-20); the issue is titled "a third grade in the skill model". So the app gains a third grade, grade 2 (`'2'` in the code), above kindergarten and grade 1. This amendment adds a grade, not only a range: the earlier amendments widened the cap of a grade that already existed.

The rest is the owner's decision of 2026-11-21, accepting the recommendations of the [grade 2 skill map](../teaching/grade-2-skill-map.md) ("I'll go with all your recommendations"); the reasoning is the map's.

Under the 2026-11-11 amendment, the grade 2 cap follows his placement: his grade 2 adds and subtracts within 1,000 by the end of the year (his grade 2 guide, units 1, 7, 8 and 9). It widens **only skill by skill, as each grade 2 skill is built**, and each skill's own amendment line, [design.md §2](../design.md) and the glossary name its exact questions, as the two amendments of 2026-11-12 do. Unlike those two, this amendment names no exact questions itself, because no grade 2 skill is built with it. **Within 100 is agreed now**, for his units 1, 3, 4 and 6. **Within 1,000 is not yet agreed**; it is to be agreed when the skills of his units 7 to 9 are reached. A grade 2 skill that has not been built asks nothing.

What does not change, as standing rules rather than new decisions: kindergarten and grade 1 are unchanged, and no grade 2 range reaches a kindergarten or grade 1 profile; the four stages stand; answers stay untimed (ADR 0010); promotion, to grade 2 as to grade 1, stays an adult action, never automatic. Decided on 2026-11-21: the speed stage sentence of the Decision above stands unchanged: there is no speed stage within 20 for grade 2 for now (to be looked at again after his unit 3; any change amends that sentence first). Placement (owner, 2026-11-21, issue #129): a grade 2 child meets every grade 1 and kindergarten skill it has not played as placement, by today's mechanism unchanged, records kept, with today's number of questions. Nothing of grade 2 is built yet.

### Amendment, 2026-12-27: starting at a grade, and when grade 2 opens

Owner decision, recorded in [ADR 0013](0013-a-grown-up-sets-the-start-and-the-pace.md): a profile that starts at a grade has the earlier grades' skills marked known by the grown-up, in place of the placement decided on 2026-11-21; and grade 2 is offered once its first nine skills are built. Built the same day. The caps, the stages and promotion by an adult only are unchanged.

On the same day the owner agreed to add recall of the addition and subtraction facts to 20 in grade 2, after those nine skills, with answers untimed. It changes the decision of 2026-11-21 that grade 2 has no speed stage within 20: his grade 2 guide wants those facts fluent by unit 8 (G2 U8 T10), and CCSS 2.OA.2 wants sums of two one-digit numbers known from memory by the end of grade 2. Its form is settled by its own ticket, which amends the Decision's speed stage sentence first. Kindergarten and grade 1 are unchanged.

### Amendment, 2026-12-27: grade 2's first nine skills, within 100 (issues #129 and #153 to #159)

Built under the 2026-11-21 amendment, which agreed within 100. The grade 2 cap widens **only for these skills' questions**, and every number in them is at most 100:

- **A number from 21 to 99** as tens and ones, never a multiple of ten; and a ten shifted in one from 51 to 99.
- **Three single digits**, exactly one pair of which makes ten (total 11 to 19).
- **Tens added and taken**, 10 to 100.
- **Two two-digit numbers added**, total at most 99, with and without a new ten; **three**, whose ones make one new ten, total at most 99.
- **A two-digit number taken from another**, the ones never equal and at least a ten left.

None has a speed stage. Kindergarten and grade 1 are unchanged. Grade 2 is offered to a grown-up with these nine built (ADR 0013).

## Consequences

- No level numbers anywhere; "level", "rung", "ladder" are not used.
- A fast child runs out of new number range and gets deeper practice instead. That may feel limiting to the child; not decided yet how the hub handles a child who has mastered everything under the cap.
- The adult must remember to promote. The adult view needs to show when a grade is complete.
