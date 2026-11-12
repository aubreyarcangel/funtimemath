# Measurements for the app's Interpretations

Each Interpretation listed in [docs/app.md](../../app.md) records a decision: the rule, its reason, and the few figures the rule itself states. What was measured in a browser to check it (the sizes, the screens walked, the boxes and gaps found) lives here, in a file with the note's own name (`NN-slug.md`), titled `# Measurements for Interpretation NN: Title`, with a link back to the note. The note links to it in one line where the log would be.

New measurements go in this folder, not in the note: add them to the note's file here, or create it. [src/app-notes.test.ts](../../../src/app-notes.test.ts) checks the names, titles and links both ways, and that no note holds a "Measured in Chromium" log.

How to measure: [docs/agents/measuring.md](../../agents/measuring.md) (`npm run measure`). The figures already here were moved out of the notes as they were written at the time; they have not been measured again with `npm run measure`.
