# The identical-pages walk

`npm run walk -- --base origin/main` proves that **nothing a child sees or hears changed**: every question of the four games walked on this checkout and on another ref, and every runner state compared. Use it for a refactor, or any change meant to leave the games as they are. The flags are in `npm run walk -- --help`.

Use `npm run measure` ([measuring.md](measuring.md)) for the other question: where things sit on the screen. The two answer different things, and a change that moves layout needs both.

| | `walk` | `measure` |
| --- | --- | --- |
| Proves | the same markup, speech and maths shown | the same boxes, and no box over another or off the screen |
| Runs in | Node, happy-dom: the game's own view, no stylesheet, no app around it | Chromium at the four iPad sizes: the real app |
| Covers | every skill, stage and fact; practice and check; three answer paths | one fixed question per skill, at one stage |
| Takes | about 9 minutes against a base on a busy 4-core machine (4 worker threads); one game or skill in seconds | 1 to 3 minutes per build |

## What is walked

A **walk** is one question (game, skill, stage, fact) in practice or in a check, answered by one path on every part: `right`; `wrong-right` (wrong, then right with the model in view); `wrong-twice` (the answer is shown). A check moves on after the first wrong try, so its two wrong paths walk the same states. Each walk passes the runner's states in order (`present 1`, `ready`, `flash`, `part 1 asked`, `part 1 helped`, `part 1 shown`, `part 2 present 1`, …, `celebrate` or `moveOn`), and at each one records:

- the page markup the game's `render` draws, hashed (the celebration's character is a fixed stand-in);
- the spoken prompt (`prompt`): its words, and its pieces hashed, so a changed recording key counts;
- the maths shown (`mathsShown`, how many pieces of maths the screen holds).

A question the game cannot present is recorded as one state, `cannot present`.

## Reading the report

The first lines give each side's walks and states. With `--base`, the differences follow: a count per game and skill, then each one by game, skill, stage, fact, kind, path and state, with both sides. A markup difference shows the stretch of markup around the first character that differs on each side. Exit code 0 means nothing differs; 1, a difference, or a walk that throws; 2, a usage error or a base that cannot be walked (older than the seams the walker uses).

Narrow a run while iterating: `--games make-ten-mover`, `--skills g1-add-across-10`. Run the whole walk before review.

## How it works

`tools/walk/walker.ts` is loaded with Vite from the checkout being walked; for `--base` it is copied into a temporary worktree of that ref (`tools/measure/tree.js`, shared with `measure`), removed however the run ends. The walks are split across worker threads. The pure parts (the walks planned, the event for each state, the comparison and the report) are in `tools/walk/lib.js`, tested by `npm test`.

## What it does not prove

- Layout, colours, motion and anything a stylesheet decides: use `measure` and its screenshots.
- The app around a game: the top bar, the hub, the picker, the rest card, the play break, the grown-up screens, and the theme's character on the celebration.
- Timing: the flash time, holds and waits are not run; a fixed clock is passed in.
- Taps on the pad and the pad guard: the walk sends the runner its answers directly.
- Paths that mix right and wrong across parts of one question, and wrong answers other than one below the right one (the view does not draw the tapped value).
- Facts the engine does not build, and flash times other than 1.5 s.
- Speech as heard: the prompt's text and pieces, not the recordings.
