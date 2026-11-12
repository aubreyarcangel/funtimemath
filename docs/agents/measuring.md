# Measuring the app in a browser

Every visual change is measured in Chromium at the four iPad sizes before review. `tools/measure/` does it: it serves this checkout with Vite, opens the real app (its own stylesheets and `createApp`) on a fixed one-question plan per skill, walks each question through its states and measures every screen. The flags are in `npm run measure -- --help`.

It needs the globally installed Playwright and its Chromium (`npm root -g`). They are not dependencies of the app; CI does not run the script, only its unit tests (`tools/measure/measure.test.js`).

## Commands

```sh
# A builder: the default set (each game and each kind of pad), every size, both worlds
npm run measure

# One skill, its numbers screen by screen
npm run measure -- --skills k-compare-to-10 --table

# A reviewer: main against the branch, only what differs, with screenshots and contact sheets
npm run measure -- --base origin/main --shots shots/review

# Before a merge that touches layout: all 25 skills; fail on a new problem or any difference
npm run measure -- --all --base origin/main --fail-on-diff
```

The default set takes about a minute; one skill about 12 s; all 25 skills about 3 minutes (4 pages at a time). `--base` measures twice. Screenshots go only to a git-ignored folder (`shots/` is). The report's first line says what was measured: this checkout's branch, and whether it has changes not committed.

With `--base`, a problem the base has too, word for word (same screen, rule, box and detail), is listed as already on base and does not fail the run; only new problems do, and with `--fail-on-diff` any difference. Without `--base` every problem fails the run.

## What is measured

A **question** is one skill's fixed fact (`tools/measure/games.js`, `SKILL_PLANS`), named `question` in the report; Match maker also has a same pair, named `same`. Each is measured at every size, inset and world. Its **states**, in the order they are reached: `flash` (the picture during its flash), `tap` (the picture waiting to be tapped), `asked`, `helped` (after a wrong first try), `part2` (Match maker: `how-many`), `part2-helped`, and so on, then `celebration`. `--wrong` chooses which parts get a wrong try.

Boxes are CSS px from `getBoundingClientRect`, written `w×h @x,y`:

| Column | What it is |
| --- | --- |
| `topbar` | the top bar's row (full width) |
| `panel`, `drawing` | the picture's white panel, and its SVG |
| `written`, `work` | the equation or bond panel, and the work inside it (Make-ten mover) |
| `pad` | the pad's kept place (shown or not) |
| `same`, `halfTop`, `halfBottom` | Match maker's "=" key and its two tap halves |
| `laneTop`, `laneBottom`, `band` | the tinted lanes drawn in the halves (`::before`), and the white band between them |
| `celebration` | the celebration card |
| `character`, `characterDrawing` | the character's box, and its drawing (scaled) |
| `counter` | one counter's diameter |
| `smallest key` | the smallest side of the smallest pad key |
| `topbarToPanel`, `panelToCharacter` | the gap from the top bar's row to the panel, and from the panel down to the character's drawing |

The selectors are one table per game in `tools/measure/games.js`; a new game needs an entry there, and the unit tests fail until it has one.

**Problems** (exit code 1): a box, key or top-bar control outside the screen; anything over a top-bar control, the pad's place or the character's drawing; the celebration card over the panel, the written panel or the "=" key; the panel over the "=" key; a box listed as steady for the game that changes between the states of one question; a page error. A state not reached within 20 s of the one before is a problem too (`state not reached`, with what the page showed): the question stops there, the states measured before it are kept, and the run goes on to the next question. Overlaps of half a pixel or less are not counted. A panel that rises into the top bar's row between its controls is not a problem; `topbarToPanel` shows it.

**Differences** (`--base`): every box, key, counter and gap that differs by more than `--tolerance` px, folded over the states and worlds that share it. If the base's first question reaches no state while this checkout's does, the measuring harness cannot run on that ref (it is older than the seams the harness uses), and the run stops there with one sentence (exit 2). The temporary worktree, and each Vite cache, is removed however the run ends, SIGINT and SIGTERM included.

## Known problems on `main`

Open; remove each line when it is fixed.

- Flash frame, the two-ten-frame picture (k-teens, g1-see-to-20), 1024×768 with a bottom inset of 20 or 34 px: the celebration card covers the top of the panel (both worlds, 8 screens).

## What is not measured

- A real iPad, or Safari: only Chromium at device scale 2.
- The safe-area insets of a real device: the bottom inset is forced through `--pad-b`.
- Keyboard focus rings, colours, and anything not in a box (what a drawing looks like inside its box: use the screenshots).
- The hub, picker, rest card and grown-up screens; the play break.
- Motion: pages run with reduced motion, so each state is measured still.
- Stages other than the one asked (`--stage`, counters by default), and facts other than each skill's own.
