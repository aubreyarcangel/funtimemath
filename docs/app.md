# The app

The first playable slice: **picker → hub → Flash frame session (with its play break) → rest card**, driven by the engine ([engine.md](engine.md)). Words in **bold** are defined in [CONTEXT.md](../CONTEXT.md). How Flash frame teaches: [teaching/flash-frame.md](teaching/flash-frame.md).

## Modules and seams

| Module | What it is | Imports |
| --- | --- | --- |
| [src/engine/](../src/engine/) | The skill model. | nothing outside itself |
| [src/pictures/](../src/pictures/) | Five frame, ten frame, two ten frames and counters: a pure layout (count + frame → filled cells in rows, fives first) and a thin SVG renderer. Owns the **tens** and **ones** colours, the same in every game and clear of the profile colours. Counters show and hide as one group. | nothing |
| [src/session/](../src/session/) | The session runner: a pure, game-agnostic state machine (no DOM, no timers, the clock passed in). It walks a plan's steps and each question's phases and produces the `Answer`s for `recordAnswer`. | engine types |
| [src/games/](../src/games/) | Game views, registered in [registry.ts](../src/games/registry.ts). [flash-frame/present.ts](../src/games/flash-frame/present.ts) turns runner state into what is shown and said; [view.ts](../src/games/flash-frame/view.ts) draws it. | engine, pictures, session, voice |
| [src/theme/](../src/theme/) | The `Theme` interface and two themes, dinosaurs (Rex) and unicorns (Sparkle). Original names, emoji art. | nothing |
| [src/rewards/](../src/rewards/) | The **collection**, fed only by `sessionFinished` and `skillMastered`. Pure logic, plus its own versioned save under `funtimemath:collection:<id>`. Only grows; no score, speed or volume input; the next hatchling depends only on how many have hatched. | engine types |
| [src/voice/](../src/voice/) | The `Speaker` interface and the device-voice speaker. Every spoken line is built in [catalogue.ts](../src/voice/catalogue.ts) from keyed sentence pieces, so recorded clips can slot in per piece later. | engine types |
| [src/app/](../src/app/) | Screens, navigation, the profile store and the play controller. The only place a concrete theme is chosen. | all of the above |

Test-only: `AppDeps.plan` lets app tests supply exact session plans instead of `planSession`, and [src/app/test-support.ts](../src/app/test-support.ts) holds their helpers (a fake speech engine behind the real device speaker, ready-made questions and saves). The app itself never sets `plan` and never imports `test-support.ts`.

Rules checked by [src/boundaries.test.ts](../src/boundaries.test.ts): outside the engine, the engine is imported only through its barrel; only `src/app` (and `src/theme`) imports a concrete theme; the engine, pictures, session runner and rewards import no theme; product code never uses the avoided words or names the credited source.

## Rules the app follows

- **Opening a profile**: load with the localStorage adapter; no save → `createChildState`; then `settleClock`. The skill model is saved after every `recordAnswer` and after `finishSession`.
- **Bad saves**: `corrupt`, `unreadable`, `wrong-profile` → `quarantine`, then start fresh. `newer-version` → the save is left untouched and an "ask a grown-up" card shows instead of play. A throwing `save` is swallowed and play continues from memory. The collection save follows the same rules.
- **Meta**: the runner reads `step.meta` only to send `kind` back, to choose reveal-and-fix after a wrong first try (`hints`), and to skip producing an answer when `scored` is false. The presentation reads only the question. Tests render a check (and placement) question and the equal practice question and compare everything shown and said before the answer.
- **Timing**: the flash lasts `question.flashMs` from the engine, timed from when the counters are painted (two animation frames). Answers are never timed; `responseMs` is only recorded.
- **Celebration (open owner question)**: the visual celebration lasts 1.8 s ([rest.ts](../src/app/rest.ts)). The next question also waits for the spoken maths line to end, so with a long line or a slow voice the celebration runs past 2 s. Both cases are tested in [app.flow.test.ts](../src/app/app.flow.test.ts). Should the line be cut at 2 s, shortened, or left to finish?
- **Wrong first try with `hints`**: no buzzer, no "wrong"; the model appears and stays and the child fixes the answer; `secondTryCorrect` is sent. A wrong fix shows the answer with the model and moves on. **Without `hints`**: no reveal; "Next one."
- **Voice gate**: a question whose spoken prompt was not heard (speech unavailable, a genuine error, or never started) is answered with `muted: true`. A line cut off by the app itself (by the next line it says, including a repeat or the first line of a new screen, or by stopping speech when the page is hidden) is "cancelled" and mutes nothing; changing screens does not stop speech by itself. Each result counts only for the question and prompt it was said for. If the prompt is heard (a repeat, or after coming back to the page) before the answer, `muted` is cleared, and once a question's prompt has been heard a later failure does not mute it. A flash starts only after the latest "Look!" has finished.
- **Coming back to the page**: a line on the hub, the ask-a-grown-up card or the rest card that was cut off by hiding is said again before the screen carries on; otherwise the screen's latest line is said again, once. In a session, the current state's effects run again (see Interpretations, 12).
- **Rewards**: engine events are applied to the collection and saved the moment `recordAnswer` or `finishSession` returns them, before the skill model is saved. The rest card only shows them. If a collection save failed, a skill the skill model records as mastered gets its creature back (not yet shown) when the profile is opened and before each rest card; mastery is applied at most once per skill. A mastery creature stays "not yet shown" in the collection until a rest card shows it, so if the child leaves or reloads first it appears on that profile's next rest card. Nothing earned is dropped.
- Taps only, on a number pad sized for the question's range. No animation on a question. Every prompt is spoken and has a repeat button.
- **Pad layout**: at most 11 buttons a row (0–10, then 11–20), sharing the row equally and allowed to shrink. At the narrowest iPad (744 px portrait) each button is (744 − 2 × 16 − 10 × 8) / 11 ≈ 57 px wide, above the 44 px touch minimum. The maths is tested against the stylesheet's values ([pad-layout.test.ts](../src/games/flash-frame/pad-layout.test.ts)); measured in a browser at 744 px: 57.45 px buttons from x = 16 to 728, none clipped.
- Nicknames only. Nothing leaves the device: no network calls, no analytics, no web fonts.

## Interpretations

Where the design was silent, these choices were made. The owner may overrule any of them.

1. **Multi-part questions (owner decision).** Each part gets its own first try and, on a helped question, its own fix. A question with two parts (how many, then how many more) is first-try correct only if every part was right on its first try. `secondTryCorrect` is false only if some part's fix was wrong. This agrees with the engine, which takes one `firstTryCorrect` per item and does not look at `expected`.
2. **No "show it again" before the first answer.** The untimed second look is the reveal after a wrong first try on a helped question, so checks stay unhelped and look the same as practice.
3. **Unbuilt games are hidden from the hub** even when unlocked. The highlight is `suggestedGame` if it is shown, otherwise the first game shown.
4. **Not in this slice**: a collection screen, the adult view and its hold gate, a grade setting, PWA/offline, recorded voice. The collection is saved so a later screen can show it.
5. **`muted`** means speech was unavailable or the utterance genuinely failed (errored, or never started within a few seconds). A line the app cut off itself does not count. There is no in-app mute toggle. A failed prompt marks the question muted; the prompt heard later, before the answer, clears it.
6. **The picture comes back for the second part.** After a right "how many", the counters show again while the child answers "how many more", in practice and checks alike, so the two stay identical.
7. **One fix per part, then the answer.** After a wrong first try on a part the child gets one fix for that part. A wrong fix (the engine's second miss) shows the answer with the model, then the question goes on; there is no third try.
8. **A full ten is drawn in the tens colour only beside more ones** (on two ten frames past 10). Single frames, and ten or fewer counters, are ones. "How many more" counters are outlined in the ones colour.
9. **Unreachable storage.** If the skill model cannot be read at all (not a bad save, the storage itself fails), the child plays from a fresh in-memory state and nothing is saved, so whatever is stored is not overwritten.
10. **Collection saves.** A present but malformed collection (a list that is not a list, or any bad entry) is corrupt, like an unreadable one: its text is kept under its own `.corrupt.<n>` key (never overwriting an earlier one) and the collection starts empty. Missing lists are filled in. One from a newer app is never overwritten. Hatchlings come one from each family in turn and repeat after the last.
11. **Leaving mid-session** (the home button, or closing the page) does not finish the session: no egg. Answers already given are kept, and so is any mastery creature they earned (shown on the next rest card).
12. **Coming back to the page.** Hiding the page cancels the current effects (speech, timers). Coming back before the first answer to a flashed question presents it again, once, with a full-length flash; otherwise the current state's prompt and effects run again, once.
13. **The off-screen prompt** uses a fact from the session just played, with fingers, real cubes or a grown-up chosen at random.
14. **Flavour words** from the theme are said on the rest card ("Roar! Meet Pip the Leafback!"), not in the between-question celebration, which only restates the maths to keep it short.
15. **Play break**: themed creatures to tap, with a continue button and no timer.
16. **A creature missing from the current theme** (an id the theme no longer has) is kept in the collection but not shown; on the rest card it is marked shown without being drawn.
17. **A hatch missed by reloading on the rest card is not replayed.** The hatchling is already in the collection; the next rest card hatches the next egg.
18. **One malformed collection entry quarantines the whole collection text.** It is kept under its own `.corrupt.<n>` key and the collection starts empty, rather than guessing which entries to trust.
19. **A finished session is counted once.** `sessionFinished` reaches the collection exactly once per finished session (tested). If the skill-model save fails, the engine does not re-emit it; a session played again after a reload is a new session and earns its own egg.
