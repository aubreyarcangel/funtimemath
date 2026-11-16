# Measuring the app in a browser

Every visual change is measured in Chromium before review, at the four iPad sizes and at the four phone sizes, at every stage on the phone. `tools/measure/` does it: it serves this checkout with Vite, opens the real app (its own stylesheets and `createApp`) on a fixed one-question plan per skill, walks each question through its states and measures every screen. The flags are in `npm run measure -- --help`.

It needs the globally installed Playwright and its Chromium (`npm root -g`). They are not dependencies of the app; CI installs them in its measure jobs, and `package.json` stays without them. The unit tests (`tools/measure/measure.test.js`) run with `npm test`.

## In CI

Every push to a branch other than `main` runs the full measure as two measures, each split into shards that run side by side as jobs (`.github/workflows/ci.yml`):

- **measure (iPad, against main)**: `--all --base origin/main`, red on a new problem only. `main`'s own problems (below) are listed as already on base.
- **measure (phone, every stage)**: `--all --phone --stages all --base origin/main`, red on any problem, including one `main` has too.

Neither passes `--fail-on-diff`: a branch that changes a screen on purpose differs from `main`. Each job's summary lists its differences and problems, and its log holds the whole report (`get_job_logs`). Read the branch's CI result for the full runs ([build-and-review.md](build-and-review.md#both)), and run the measure locally only for the skills and sizes you are working on, with `--skills`, `--sizes` and `--stage`: a full run takes 9 to 18 minutes in a cloud session, and CI runs it on every push anyway.

## Commands

```sh
# A builder: the default set (each game and each kind of pad), every iPad size, both worlds
npm run measure

# And the phone: the default set at the four phone sizes, at every stage
npm run measure -- --phone --stages all

# One skill, its numbers screen by screen
npm run measure -- --skills k-compare-to-10 --table

# A reviewer: main against the branch, only what differs, with screenshots and contact sheets
npm run measure -- --base origin/main --shots shots/review

# All 25 skills (CI runs both on every branch push): the iPad against main, failing on a new problem
npm run measure -- --all --base origin/main

# ... and every skill on the phone, at every stage: fails on any problem
npm run measure -- --all --phone --stages all
```

**Before review**, a builder of any visual change runs the measure for the skills changed, at the iPad sizes and at the phone sizes at every stage, and reads CI for the last two (all 25 skills: the iPad against `main`, and the phone at every stage). A phone fault often shows at one stage only (a clipped equation at the numerals stage), so measure the phone at every stage, not only at counters. Add `--base origin/main` to the phone run to see what changed there. Add `--fail-on-diff` only to a run meant to change nothing, such as a refactor's.

The default set takes about a minute; one skill about 12 s; all 25 skills about 3 minutes (4 pages at a time). The phone at every stage measures about four times as many questions (every stage, two insets at each size): the default set about 2 minutes, all 25 skills about 9 minutes. `--base` measures twice. Screenshots go only to a git-ignored folder (`shots/` is). The report's first line says what was measured: this checkout's branch, and whether it has changes not committed.

With `--base`, a problem the base has too, word for word (same screen, rule, box and detail), is listed as already on base and does not fail the run; only new problems do, and with `--fail-on-diff` any difference. Without `--base` every problem fails the run.

## What is measured

A **question** is one skill's fixed fact (`tools/measure/games.js`, `SKILL_PLANS`), named `question` in the report; Match maker also has a same pair, named `same`. Each is measured at every stage asked, size, inset and world. A question at a stage other than counters carries the stage after an `@`: `question@numerals`. Its **states**, in the order they are reached: `flash` (the picture during its flash), `tap` (the picture waiting to be tapped), `asked`, `helped` (after a wrong first try), `part2` (Match maker: `how-many`), `part2-helped`, and so on, then `celebration`. `--wrong` chooses which parts get a wrong try.

**Sizes**: the four iPad sizes (1180×820, 1024×768, 820×1180, 744×1133) by default; with `--phone`, the four phone sizes of issue #102 instead: an iPhone 16 upright in Safari (393×659) and from the Home Screen (393×852), and sideways (852×393, and 852×283 with Safari's tab bar). **Insets** (the bottom safe-area inset, `i0` and so on): 0 at every size, and also 20 and 34 px at 1024×768, 34 px at the phone upright and 21 px at the phone sideways; `--insets` sets them for every size instead.

**Stages**: counters by default; `--stages all` asks for counters, blank, numerals and missing; `--stages` also takes a list, and `--stage` one (`fast` only by name). A skill that does not have a stage asked (Match maker has only counters) is not measured at it: the report names every such skill and stage in one line after the problems (`Skipped, a stage the skill does not have: ...`). A skipped stage is not a problem and does not change the exit code; a run where every stage asked is skipped stops with a usage error.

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
| `counter` | one counter's diameter; within 100, the working frame's (or the taken counters'), not a small ten's |
| `small ten` (`smallTenCounter`) | Make-ten mover only, where the picture draws small tens: one counter's diameter in a small ten |
| `smallest key` | the smallest side of the smallest pad key |
| `topbarToPanel`, `panelToCharacter` | the gap from the top bar's row to the panel, and from the panel down to the character's drawing |

The selectors are one table per game in `tools/measure/games.js`; a new game needs an entry there, and the unit tests fail until it has one.

**Problems** (exit code 1): a box, key or top-bar control outside the screen; anything over a top-bar control, the pad's place or the character's drawing; the celebration card over the panel, the written panel or the "=" key; the panel over the "=" key; a box listed as steady for the game that changes between the states of one question; a page error. A state not reached within 20 s of the one before is a problem too (`state not reached`, with what the page showed): the question stops there, the states measured before it are kept, and the run goes on to the next question. Overlaps of half a pixel or less are not counted. A panel that rises into the top bar's row between its controls is not a problem; `topbarToPanel` shows it.

**Differences** (`--base`): every box, key, counter and gap that differs by more than `--tolerance` px, folded over the states and worlds that share it. If the base's first question reaches no state while this checkout's does, the measuring harness cannot run on that ref (it is older than the seams the harness uses), and the run stops there with one sentence (exit 2). The temporary worktree, and each Vite cache, is removed however the run ends, SIGINT and SIGTERM included.

## Known problems on `main`

Open; remove each line when it is fixed.

- Flash frame, the two-ten-frame picture (k-teens, g1-see-to-20), 1024×768 with a bottom inset of 20 or 34 px: the celebration card covers the top of the panel (both worlds, 8 screens).

## What is not measured

- A real iPad or phone, or Safari: only Chromium at device scale 2 (an iPhone 16 is 3). Sizes other than the four iPad and four phone sizes, such as an iPhone SE (375×553, not a target).
- The safe-area insets of a real device: the bottom inset is forced through `--pad-b`. A phone held sideways also has insets left and right (`--pad-l`, `--pad-r`); they are not measured.
- The fonts of a real device. The app asks for a rounded font (`--font` in `src/app/styles.css`); a cloud session and CI have none, and draw `system-ui` with Inter (`.github/fonts/56-prefer-inter.conf`). A machine without that rule draws a wider fallback, and the numbers change: on a GitHub runner with DejaVu Sans, the written panel at the missing stage was off the screen or under the top bar at the phone sizes. Compare numbers only between machines with the same font (the report does not say which font drew it).
- Keyboard focus rings, colours, and anything not in a box (what a drawing looks like inside its box: use the screenshots).
- The hub, picker, rest card and grown-up screens; the play break.
- Motion: pages run with reduced motion, so each state is measured still.
- Stages other than those asked (`--stages`, counters by default), and facts other than each skill's own.
