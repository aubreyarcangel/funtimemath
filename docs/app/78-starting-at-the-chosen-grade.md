# Interpretation 78: Starting at the chosen grade

78. **Starting at the chosen grade** (issue #150; [ADR 0013](../adr/0013-a-grown-up-sets-the-start-and-the-pace.md), points 2 and 3). A child who starts in grade 1, or moves up to it, begins on grade 1 work. The kindergarten skills not started are **marked known** on the grown-up's word, with no quick questions.
    - **In the skill model** a mark is an entry in the save's `marks`, beside the skill's own record, which is never touched ([engine.md](../engine.md), "Skills marked known"). So moving back lifts the marks and finds every record as it was.
    - **Started** means any answer given, a quick question included. Quick questions still waiting in a save stay.
    - **Rex and Sparkle** get no mark unless a grown-up changes their grade. A new Sparkle on a device that has the two still gets the quick questions, as before.
    - **The progress screen** shows a marked skill as "You said they know it", with an icon and colour of its own, never as "Knows it". Its page brings it back ([Interpretation 83](83-marking-a-skill-known-and-the-faster-pace.md)); so does moving back to kindergarten. The headline counts only skills the child has shown they know.
    - **Grade complete** does not wait for marked skills (owner, 2026-12-27). The banner says how many there are: "Grade 1 complete: Comet knows 18 skills, and 21 more count as known on your word."
    - **The grade panel** names the skills that will count as known, and says which games are put away. A game with only marked skills has nothing to ask, so it leaves the hub until its first grade 1 skill opens. Many ways has no grade 1 skill, so it stays away. A new grade 1 child starts with three games: Flash frame, Bond builder and Equal cuts.
    - **A mastery creature** is never earned by a mark.
