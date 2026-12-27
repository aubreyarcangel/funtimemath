# Measuring the app in a browser

Every visual change is measured in Chromium before review, at the four iPad sizes and at the four phone sizes, at every stage on the phone. `tools/measure/` does it: it serves this checkout with Vite, opens the real app (its own stylesheets and `createApp`) on a fixed one-question plan per skill, walks each question through its states and measures every screen. The flags are in `npm run measure -- --help`.

It needs the globally installed Playwright and its Chromium (`npm root -g`). They are not dependencies of the app; CI installs them for the long proofs, and `package.json` stays without them. The unit tests (`tools/measure/measure.test.js`) run with `npm test`.

## In CI

When a pull request is opened or marked ready, and when a run is dispatched for a later head, CI runs the full measure as two steps of its one job (`.github/workflows/ci.yml`; when and what is skipped: [build-and-review.md](build-and-review.md#both)). It does not run at a later push, nor when the branch changes only docs.

- **measure (iPad, against main)**: `--all --base origin/main`, red on a new problem only. `main`'s own problems (below) are listed as already on base.
- **measure (phone, every stage)**: `--all --phone --stages all --base origin/main`, red on any problem, including one `main` has too.

Neither passes `--fail-on-diff`: a branch that changes a screen on purpose differs from `main`. The run's summary lists each one's differences and problems, and the log holds the whole reports (`get_job_logs`). Read the branch's CI result for the full runs ([build-and-review.md](build-and-review.md#both)), and run the measure locally only for the skills and sizes you are working on, with `--skills`, `--sizes` and `--stage`. CI runs it once for a pull request (its merge with `main`).

## One walk for every size

A question is walked once in each world, in a frame, and each state is measured at every size and inset by giving the frame that size. Nothing moves on a measured screen (reduced motion), so a screen's boxes follow from its markup, the stylesheets and the size alone, and this gives what a page opened at that size gives. Where the app itself draws by the size, it does not: a size that answers any media query the app has asked otherwise than the walk's own size (a phone upright, an iPad upright) gets a walk of its own, and every size does when the app reads or watches the size any other way (`tools/measure/harness.html`). The one reading let be is a pad key's box at a tap, which the pad guard takes. Timers run on the harness's own clock, which jumps to the next one, so no wait costs real time.

`--separate` opens a page for every question at every size, as before; `--shots` does so too. Compare the two (`--json`) after a change to the harness. On 2026-12-22 all 2,628 iPad and 8,240 phone screens were the same, to 0.01 px, as those of the measure before this.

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

# All 48 skills (CI runs both for a pull request): the iPad against main, failing on a new problem
npm run measure -- --all --base origin/main

# ... and every skill on the phone, at every stage: fails on any problem
npm run measure -- --all --phone --stages all
```

**Before review**, a builder of any visual change runs the measure for the skills changed, at the iPad sizes and at the phone sizes at every stage, and reads CI for the last two (all 48 skills: the iPad against `main`, and the phone at every stage). A phone fault often shows at one stage only (a clipped equation at the numerals stage), so measure the phone at every stage, not only at counters. Add `--base origin/main` to the phone run to see what changed there. Add `--fail-on-diff` only to a run meant to change nothing, such as a refactor's.

All 48 skills take about 9 s at the iPad sizes and about 40 s at the phone sizes at every stage (4 pages at a time, on a 4-core machine; until 2026-12-22, 4 and 13 minutes). `--base` measures twice. Screenshots go only to a git-ignored folder (`shots/` is). The report's first line says what was measured: this checkout's branch, and whether it has changes not committed.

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

**Problems** (exit code 1): a box, key or top-bar control outside the screen; anything over a top-bar control, the pad's place or the character's drawing; a line of text wider than its box where the game lists one (`text` in `GAME_BOXES`); the celebration card over the panel, the written panel or the "=" key; the panel over the "=" key; a box listed as steady for the game that changes between the states of one question; a `counter` or a `small ten` too small to see (below); a known small screen no longer too small (below); a page error. A state not reached within 20 s of the one before is a problem too (`state not reached`, with what the page showed): the question stops there, the states measured before it are kept, and the run goes on to the next question. Overlaps of half a pixel or less are not counted. A panel that rises into the top bar's row between its controls is not a problem; `topbarToPanel` shows it.

**Too small**: a `counter` under 12 px, or a `small ten`'s counter under 6 px (the floors, owner, 2026-11-15; `FLOORS` in `tools/measure/lib.js`). Sizes are judged to 0.1 px, as the report gives them, and at the floor is not a problem: Match maker's strip of 20 on a phone, accepted at 12 px on purpose, measures 11.97. Small tens show how many tens there are, not counters to count one by one, so their floor is lower. The problem names the screen (skill, stage, size, inset, world, state) and the size measured: `too small | counter | 9.3 px, under the 12 px floor`.

**Known small screens** (`KNOWN_SMALL` in `tools/measure/games.js`) are screens under a floor that the owner has accepted, each recorded in an Interpretation. A run takes them off the problems and sums them up in one line after the problems (`Known small screens, accepted by the owner (they do not fail the run): ...`: how many screens and entries, each counter's range, the Interpretations; `--json` has each entry's sizes and screens under `knownSmall`); they do not change the exit code. An entry names skills, stages, a size, insets and the counter (`counter` or `small ten`), and covers every state and world of them; its `least` is the smallest size accepted, and a screen it names that measures smaller still is a problem. Each skill, stage and inset of an entry that a run measures and finds nowhere under the floor is a problem too (`no longer too small`): take it off the list, or narrow the entry, in the same branch.

Add an entry only with the owner's agreement and an Interpretation that records the screen and its size. A new screen under a floor is otherwise a problem to fix or to bring to the owner, never one to list.

**Differences** (`--base`): every box, key, counter and gap that differs by more than `--tolerance` px, folded over the states and worlds that share it. If the base's first question reaches no state while this checkout's does, the measuring harness cannot run on that ref (it is older than the seams the harness uses), and the run stops there with one sentence (exit 2). The temporary worktree, and each Vite cache, is removed however the run ends, SIGINT and SIGTERM included.

## Known problems on `main`

Open; remove each line when it is fixed.

- Flash frame, the two-ten-frame picture (k-teens, g1-see-to-20), 1024×768 with a bottom inset of 20 or 34 px: the celebration card covers the top of the panel (both worlds, 8 screens).

## The flight

The measure plays each skill's one question with no flight: its harness passes `flight: null` (and runs with reduced motion, where the app plays no flight anyway), so the screens it measures are drawn exactly as on `main` and its runs stay comparable with it; a ref older than the flight ignores the setting. Chosen for issue #115 as the smallest change: the measure never reached the play break or the rest card (one question, no break), so nothing it measures changed.

The flight's own screens have their own check, `npm run flight-check` (`tools/flight/`; flags in `npm run flight-check -- --help`). It plays sessions of two questions in Chromium, with WebGL drawn in software (SwiftShader), through the play break's run-up and the whole flight to the rest card, at the four iPad and four phone sizes (and the phone's insets), and checks each of the flight's screens: the 3D view fills the screen; the top bar's buttons, "Keep playing" when the run-up ends and the rainbow bar while flying are wholly on the screen and nothing covers them; the rest card comes after the flight; the page logs no error. Since the review of issue #116: the tiger standing at the play break's stop, wings and all, once the camera has come round beside it, is wholly inside the screen with 8 px to spare (the harness reads its box on the screen from the flight; while the camera is still coming round, its legs may be below the screen's edge for a moment, as in run 132). Since issue #117: the constellation snapping together over the glide is wholly on the screen and clear of the top bar's buttons and name tag; after its sessions, each screen goes home to the hub (its buttons, the moon button among them, on the screen and uncovered), opens My sky, and checks that it shows one constellation for each session played, each wholly on the screen, in each of its six places brought to the screen in turn, and clear of the top bar and the arrows, and the Sky Tiger clear of the arrows (Interpretation 80). My sky has no other measure: the measure plays one question per skill and reaches no hub, rest card or My sky, and the walk draws no app around a game, so neither changes for it. Since Interpretation 70 ([app/70](../app/70-the-hubs-tiles-keep-clear.md)): before it plays, each screen opens Sparkle's hub (seven games, then all eight) and Rex's (one), and after the flights Rex's again, and checks each tile as drawn (its drop, the suggestion's gold ring and star, its tilt, and its nudge at its largest; measured with reduced motion) is wholly on the screen and clear of the top bar's buttons and name tag and of the character's box, and that its name is whole in its pill; `--hub-only` checks only the hubs, without WebGL, in about a minute for every screen. Each screen plays two sessions in a row ("keep going" on the rest card) on a profile that has already finished some sessions (`STARTS` in `lib.js`), so between them the iPad's screens play all four of the tiger's acts and so do the phone's, and the flight goes through all five skies (Interpretation 82; until then each group flew all five); each session's act and sky (the page's `data-act` and `data-sky`) must be the next in order, and its run-up's sky the same. An act that is not the flight is left to play itself: its view, the top bar and Moon dance's five stones are checked as the flight's controls are, then the constellation it makes as the flight's. For each flight it reports the busiest frame's draw calls, triangles and points (`renderer.info`, the most of each over the flight). `--sessions N` plays more in a row, `--from N` starts the first screen's profile at N finished sessions, the next at N + 1, and so on. A screen where the flight cannot be drawn (no WebGL) is a problem, not a quiet fallback. The flight's clock is the harness's (`clock=frames`): it moves 400 ms for each frame drawn and stands still while a screen is looked at, so the same moments are checked however fast the machine draws, and it draws a tenth of the pixels each way, since nothing checked reads one (not with `--shots`). Until 2026-12-22 the clock was the wall's, 4 times as fast, and software WebGL fell behind it: the tiger at the stop was measured with the camera still on its way round, and the check failed on `main`'s own screens. Five screens are played at once, for most of a screen's time is the app's own waits; it takes about a minute and a half on two cores (about 11 before). A step waits up to 45 s, and a screen whose only problems are waits that ran out is played once more, so a slow moment of software WebGL on a loaded runner does not fail the run (CI run 125 failed once at the old 30 s wait). `--shots DIR` saves a screenshot of each screen checked. CI runs it with the measure as **flight (iPad and phone)**, red on any problem, when the branch touches `src/flight/`, `src/app/`, `src/rewards/` or `tools/flight/`, or the top-level `package.json` or `package-lock.json`, which hold three.js's version (beyond the four paths of issue #113's comment, by the owner's decision of 2026-11-20), and not in a run dispatched for named skills. The pure parts are in `tools/flight/lib.js`, tested by `npm test`.

**Stills only you look at** (a moment, a pose, a check you then describe): take them at device scale 1 and save them as JPEG at about 60% quality, several frames tiled into one contact sheet, then read the sheet. A full-size still at device scale 2 read into context cost 0.25 to 0.57 MB each, as a JPEG already (Interpretation 68's stills): the scale is the cost, not the format. Keep device scale 2 for stills a person will see.

## What is not measured

- A real iPad or phone, or Safari: only Chromium at device scale 2 (an iPhone 16 is 3). Sizes other than the four iPad and four phone sizes, such as an iPhone SE (375×553, not a target).
- The safe-area insets of a real device: the bottom inset is forced through `--pad-b`. A phone held sideways also has insets left and right (`--pad-l`, `--pad-r`); they are not measured.
- The fonts of a real device. The app asks for a rounded font (`--font` in `src/app/styles.css`); a cloud session and CI have none, and draw `system-ui` with Inter (`.github/fonts/56-prefer-inter.conf`). A machine without that rule draws a wider fallback, and the numbers change: on a GitHub runner with DejaVu Sans, the written panel at the missing stage was off the screen or under the top bar at the phone sizes. Compare numbers only between machines with the same font (the report does not say which font drew it).
- Keyboard focus rings, colours, and anything not in a box (what a drawing looks like inside its box: use the screenshots).
- The picker, rest card and grown-up screens, and the hub beyond its tiles and buttons (the flight check); the play break (its creatures, and what the flight draws inside its 3D view: the flight check looks only at boxes).
- Motion: pages run with reduced motion, so each state is measured still.
- Stages other than those asked (`--stages`, counters by default), and facts other than each skill's own.
