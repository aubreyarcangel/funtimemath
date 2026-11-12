# Measurements for the app's Interpretations

Each Interpretation listed in [docs/app.md](../../app.md) records a decision: the rule, its reason, and the few figures the rule itself states. What was measured in a browser to check it (the sizes, the screens walked, the boxes and gaps found) lives here, in a file with the note's own name (`NN-slug.md`), titled `# Measurements for Interpretation NN: Title`, with a link back to the note. The note has a short link to it in place of each log it moved, so a note that had two logs has two links, and the file has the logs in the same order, separated by a rule. Interpretation 35 is the exception: the whole note is a measurement record, so it stays whole.

New measurements go in this folder, not in the note: add them to the note's file here, or create it. [src/app-notes.test.ts](../../../src/app-notes.test.ts) checks that each file here belongs to a note, carries its number and title, and is linked both ways, and that no note carries a log under the old "Measured in Chromium" heading. It cannot tell a log written some other way.

How to measure: [docs/agents/measuring.md](../../agents/measuring.md) (`npm run measure`). The figures already here were moved out of the notes as they were written at the time; they have not been measured again with `npm run measure`.
