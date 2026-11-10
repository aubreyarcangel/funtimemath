# Flash frame prototype (throwaway)

A one-file prototype to watch Rex (kindergarten) and Sparkle (grade 1) play on the iPad. It answers two questions: which flash durations work, and whether "predict, then check yourself" works for a five-year-old. It is not the real game. Delete it once those questions are answered.

## Open it

- Serve the repo statically (for example `npx serve public`) and open `/prototype/flash-frame/` in Safari on the iPad, or open `index.html` directly.
- Hold the iPad in landscape. Turn the volume up and the silent switch off. Speech starts after the first tap on Rex or Sparkle.
- Grown-ups: hold the small dot in the top-right corner for 3 seconds. There you can see results, lock a flash duration, set the number range, copy results as CSV and clear them.

## How it plays

A session is 12 questions, with a 10-second play break after question 6 and a rest card at the end, where an egg hatches.

Each question has three steps:

1. The frame flashes and the child taps "how many". This is the prediction.
2. The counters come back so the child can check. If the answer was not right, the child taps again with the counters in view.
3. The child taps "how many more make 10" (Rex) or "make 20" (Sparkle).

Only first tries are logged. The flash starts at 3000 ms and steps through 2000, 1500, 1000 and 500 ms. It gets shorter after 4 first-try right answers in a row, and longer after 2 misses in the last 3. A first try where "show it again" was used counts as a miss for this.

For clean comparisons between durations, lock one duration per sitting in the adult view. While the duration adapts, each duration sees a biased set of answers: it only gets shorter after a run of right answers.

"Show it again" (the eye button) shows the counters until the child taps the eye or the frame again.

## What to watch for

- Does the five-year-old really predict, or tap anything and wait for the reveal? Look for a pause and a look at the frame before tapping, against an instant guess.
- Does the check step help? After a miss, does the child look at the counters and correct the answer, or just tap other numbers?
- At which duration does counting by ones stop working? Watch for pointing or lips moving. Does "5 and some more" (or "10 and some more") seem to take over?
- Is "show it again" used, and when: after a guess, or straight away every time?
- Does "how many more make 10/20" work with the empty boxes in view?
- Is the voice clear enough? Does any child need the speaker button?
- Is the play break too long or too short? Does the rest card's off-screen prompt happen?

Write notes alongside the CSV. Response times are recorded but are never shown to the child.
