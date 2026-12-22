# The identical-pages walk

`npm run walk -- --base origin/main` proves that **nothing a child sees or hears changed**: every question of the seven games walked on this checkout and on another ref, and every runner state compared. Use it for a refactor, or any change meant to leave the games as they are. The flags are in `npm run walk -- --help`.

Use `npm run measure` ([measuring.md](measuring.md)) for the other question: where things sit on the screen. The two answer different things, and a change that moves layout needs both.

| | `walk` | `measure` |
| --- | --- | --- |
| Proves | the same markup, speech, maths shown and answer recorded | the same boxes, and no box over another or off the screen |
| Runs in | Node, on a small page of the walk's own (happy-dom where a view needs more): the game's own view, no stylesheet, no app around it | Chromium at the four iPad sizes: the real app |
| Covers | every skill, stage and fact; practice and check; three answer paths | one fixed question per skill, at one stage |
| Takes | about a minute against a base on two cores (9 minutes before 2026-12-22); one game or skill in seconds | 10 to 40 seconds per build |

## What is walked

A **walk** is one question (game, skill, stage, fact) in practice or in a check, answered by one path on every part: `right`; `wrong-right` (wrong, then right with the model in view); `wrong-twice` (the answer is shown). A check moves on after the first wrong try, so its two wrong paths walk the same states. Each walk passes the runner's states in order (`present 1`, `ready`, `flash`, `part 1 asked`, `part 1 helped`, `part 1 shown`, `part 2 present 1`, …, `celebrate` or `moveOn`), and at each one records:

- the page markup the game's `render` draws, hashed (the celebration's character is a fixed stand-in);
- the spoken prompt (`prompt`): its words, and its pieces hashed, so a changed recording key counts;
- the maths shown (`mathsShown`, how many pieces of maths the screen holds);
- the answer the runner recorded on the step into that state (`firstTryCorrect`, `secondTryCorrect`, `kind`, `muted`, `itemKey`, …), which feeds mastery.

A question the game cannot present is recorded as one state, `cannot present`.

The engine lists Match maker's same pairs three times in k-compare-to-10 and g1-compare-to-20, so that about one question in five is a same pair (k-compare-to-5 lists each once). The walk plans every copy: the totals count the copies, and a difference on one is reported once.

## Reading the report

The first lines give each side's walks and states. With `--base`, the differences follow: a count per game and skill, then each one by game, skill, stage, fact, kind, path and state, with both sides. A markup difference shows the stretch of markup around the first character that differs on each side. A walk that throws is listed by side after the differences, even when both sides throw the same. Exit code 0 means nothing differs and no walk throws; 1, a difference, or a walk that throws on either side; 2, a usage error or a base that cannot be walked (older than the seams the walker uses). With `--pass-on-diff`, a difference is reported and exits 0; only a walk that throws exits 1.

Narrow a run while iterating: `--games make-ten-mover`, `--skills g1-add-across-10`.

## In CI

When a pull request is opened or marked ready, and when a run is dispatched for a later head, CI runs the whole walk as a step of its one job: `--base origin/main --pass-on-diff` (`.github/workflows/ci.yml`; a run dispatched with `skills` walks only those). It does not run at a later push, nor when the branch changes only docs ([build-and-review.md](build-and-review.md#both)). It is red only on a walk that throws; its summary gives the counts and the differences, and a reader judges from it whether a difference is meant. A refactor's walk is proven when the run's summary says `Differences: none.` and `No walk throws.`. Read the branch's CI result for the whole walk ([build-and-review.md](build-and-review.md#both)), and run the walk locally only for the games or skills you are working on: CI runs it once for a pull request (its merge with `main`).

## How it works

`tools/walk/walker.ts` is loaded with Vite from the checkout being walked; for `--base` it is copied into a temporary worktree of that ref (`tools/measure/tree.js`, shared with `measure`), removed however the run ends, piped to `head` included. The walks are split across worker threads. The pure parts (the walks planned, the event for each state, the comparison and the report) are in `tools/walk/lib.js`, tested by `npm test`.

Each state is drawn on the walk's own page (`tools/walk/page.ts`), the few parts of the DOM the views draw with, because happy-dom took nearly all of the walk's time. It never guesses: a view that uses anything else is refused, that walk is drawn by happy-dom from its start, and the report counts such walks and names the first thing missing. A few are only slow; add the missing part to `page.ts` when there are many. A walk that throws is always drawn again by happy-dom, so what it throws is what a whole DOM gives. After a change to `page.ts`, run `npm run walk -- --check-page` (about 4 minutes), which draws every walk both ways and fails where they differ; on 2026-12-22 all 147,357 states were the same. `page.test.ts` holds the first and last question of every skill and stage to it.

Each walk's plan step is built by the test kit's `questionStep` ([testing.md](testing.md#the-test-kit)), the planner's own rule, taken from the tree being walked: a change to that rule shows as a difference. A base from before the kit (#84, merged as `e3bb997`) has no `src/test-support/`; its walks are built by this checkout's rule, and the report says so under the base's counts. Such a base cannot show a change to the step rule itself; `kit.test.ts` still holds the rule to the planner.

## What it does not prove

- Layout, colours, motion and anything a stylesheet decides: use `measure` and its screenshots.
- The app around a game: the top bar, the hub, the picker, the rest card, the play break, the flight, the grown-up screens, and the theme's character on the celebration. The flight (issue #115) is wholly outside what the walk draws, so the walk needed no change for it and stays comparable with `main`; its screens have their own check ([measuring.md](measuring.md#the-flight)).
- Timing: the flash time, holds and waits are not run; a fixed clock is passed in.
- Taps on the pad and the pad guard: the walk sends the runner its answers directly.
- Paths that mix right and wrong across parts of one question, and wrong answers other than one below the right one (the view does not draw the tapped value).
- Facts the engine does not build, and flash times other than 1.5 s.
- Warm-up and placement questions: only practice and delayed checks are walked.
- Speech as heard: the prompt's text and pieces, not the recordings.
