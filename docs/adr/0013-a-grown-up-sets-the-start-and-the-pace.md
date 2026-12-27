# A grown-up sets the starting point and the pace; the checks still decide mastery

Status: accepted (owner, 2026-12-27). Decided, not built yet.

## Context

A child ahead of the app's order gets bored: a simulated grade 1 child who answers everything right spends most of the first sessions on kindergarten questions, and a grade 2 child would first get four questions on every earlier skill (39 skills now, 156 questions; [ADR 0001](0001-grade-caps-and-depth-stages.md), placement decision of 2026-11-21). A grown-up often knows what the child can do already.

## Decision

1. **Created profiles.** A grown-up creates each profile: a nickname, a starting grade, and one of the two worlds, whichever the grade. A new device starts with creating the first one and shows neither Rex nor Sparkle. The voice greets a created profile without its nickname, which has no recording. A grown-up can change the nickname later, and can delete a profile, with a held press and a clear warning, since its progress is gone for good.
2. **The grown-up's word is taken.** A profile that starts at a grade has the earlier grades' skills **marked known**, with no placement questions. This replaces the placement decision of 2026-11-21.
3. **Moving ahead, both ways.** A grown-up can mark a single skill as known, or move the child up a whole grade. Either can be undone. When a child moves up mid-grade, skills already started carry on and the others are marked known.
4. **Faster pace, a setting per profile, off by default.** With it on, a new skill opens with 4 **opening questions**. With 3 or more right the child skips the practice stages, and the skills that build on it can open at once. The three delayed checks still have to pass before the skill is mastered, and a missed check sends it back to its first stage. Turning it on affects only skills the child has not started. With it off, everything works as before.
5. **Grade 2 opens when nine skills are built**: his units 1 and 3 to 100, in the [grade 2 skill map](../teaching/grade-2-skill-map.md)'s order. This replaces opening it with its first skill (issue #129, decision 4).

6. **A mark that proves wrong.** The app never lifts a mark by itself. When a child struggles with work that builds on a marked skill, the progress screen suggests bringing it back and the grown-up decides.
7. **New work gets its turn.** The hub's highlighted game goes to new work at least every other session, for every profile. Today the most overdue check always wins: in simulations of one session a day, Make-ten mover opened about day 19 and was first highlighted on day 110 or later. Some checks come a little later for it.

## Constraint: Rex's and Sparkle's saved data

The owner's requirement (2026-12-27), for every change under this decision: nothing in it alters, resets or hides the progress or the collection already saved for Rex and Sparkle on any device.

- A device with a save for either one, of either kind (progress or collection), keeps both profiles. A save that cannot be read, or storage out of reach, counts as a save: the app never takes it for a new device.
- Their saves stay under the keys and ids they have now. Nothing is marked known and no setting is turned on for them unless a grown-up does it. Quick questions still waiting for them stay as they are.
- Each ticket that touches saves, profiles or the skill list has a test that loads both profiles' saves from before it and finds every record and reward unchanged.

## Considered options

- Four placement questions on every earlier skill (as before), or one mixed check of about 12: both put easy questions before the work that fits.
- A faster pace for every child: the owner wanted it to be the grown-up's choice, so it cannot weaken mastery unasked.

## Consequences

- Marked known is not **mastered**: no check has passed, and it earns no mastery creature. The progress screen shows the two apart.
- [ADR 0002](0002-mastery-accuracy-window-plus-delayed-checks.md)'s mastery rule is unchanged. A faster pace changes only how a child reaches the checks.
