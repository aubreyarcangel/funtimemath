# Writing tests

## The test kit

A test takes what it shares with other tests from the kit, [`src/test-support/`](../../src/test-support/index.ts), and keeps no copy of its own:

- **A plan step**: `questionStep(question, kind)` builds it by the planner's own rule for its meta. `planOf(game, ...steps)` makes a plan.
- **A walk through the runner**: `begin(question, { kind, now, presentSteps, partSteps })` starts the runner on one question, with exactly the game steps the test means to walk (some Make-ten mover tests leave `presentSteps` out on purpose). `drive(state, events)` applies events exactly as given, to reach one precise state. `walk(state, script, options)` plays the question with a script of taps (a list, or `along('right' | 'fixed' | 'wrong')`, or `wrongAt(part)`) and gives every state it passed; `walkTo` gives where it stopped. A list of taps must be used up: taps left when the walk stops are an error.
- **A child's state at a named point**: `stagesAt(state, skill, point, now, stages?)` puts stages `open`, `mastered` (`SETTLED`: 5 days ago, gate 15 days ago) or `checking`, days counted back from `now`; `placementPassed` passes a placement; `masteryCreatureAwarded` records a mastered skill's creature as earned, and refuses a skill with a stage not mastered. `serialize` the result when a test needs a save. Engine tests import these from `src/engine/test-helpers.ts`, since the engine imports nothing outside itself.
- **For heavy tests**: `nextTask` and `HEAVY_MS` (below).
- **A stylesheet read without a browser**: `cssRules` (each rule with the media query it stands in), `cssBlocks`, `selectorsOf`, `declarationsOf`, and `cssLength`, which computes a length written with `calc()`, `min()`, `max()`, `clamp()`, px, vh, vw and custom properties at a given screen size, and throws on anything else, including what a browser would drop (`10px+5px`, a length times a length, a length plus a number, a division by 0) ([`css.ts`](../../src/test-support/css.ts); used by the phone's tests).

Raw save JSON belongs only in a test whose point is the saved shape itself: a newer version, a save from before a skill existed, a corrupt or normalised record.

The planner's step rule is exported from `src/engine/plan.ts` for the kit alone. It stays out of the engine's barrel, and [`boundaries.test.ts`](../../src/boundaries.test.ts) holds that, and that outside the engine only the session runner reads a step's meta.

[`kit.test.ts`](../../src/test-support/kit.test.ts) holds the kit to the planner, the runner and the engine's load. When you change the kit, see it go red there and in the tests that use it.

## Heavy tests in happy-dom

A test is **heavy** when it draws and queries many pages in happy-dom: every fact, at every stage, in practice and in a check. The shift tests ([`shift-hidden.test.ts`](../../src/games/make-ten-mover/shift-hidden.test.ts), [`shift-masked.test.ts`](../../src/games/make-ten-mover/shift-masked.test.ts)) and the highlight sweep ([`highlight-test-support.ts`](../../src/games/make-ten-mover/highlight-test-support.ts)) are heavy. Which of the three measures below a test needs depends on what it does.

### Let each task end

happy-dom keeps each query's result behind a `WeakRef`. A `WeakRef` keeps what it holds alive until the task that made it ends. A test that draws and queries every page in one task keeps every page in memory; the highlight sweep reached gigabytes this way.

When one test draws and queries thousands of pages, make it `async` and `await nextTask()` in its loop. The shift tests await it once per fact; the highlight sweep awaits it once per fact and stage. `nextTask()` is a promise around `setTimeout(resolve, 0)`: the current task ends, and the pages drawn before it can be freed. It is in the kit.

Some tests draw and query fewer pages and pass with only a longer time limit: for example, the "move nothing" test in [`highlight.test.ts`](../../src/games/make-ten-mover/highlight.test.ts) holds each page as an element and never awaits `nextTask()`. The code gives no page count at which `nextTask()` becomes needed.

### Keep pages as strings when one is held

When a page must be held while others are drawn, such as the first fact's page compared with every other fact's, hold it as its markup, a string (`outerHTML`, or a helper that returns one, such as `masked()`), and compare strings with `toBe`. A string holds no element, so the held page does not keep its elements alive. `shift-masked.test.ts` does this. A test that looks at each page once and lets it go can keep it as an element: `shift-hidden.test.ts` searches each page with `numbersIn()` and still awaits `nextTask()` per fact.

The highlight sweep goes further: it searches markup text with regular expressions and queries no element itself. The renderers still query their own drawings, so the sweep still awaits `nextTask()`.

### Give it a time limit

Vitest gives a test 5 s. When a test can run longer, pass a longer limit as the last argument of `it`. The shift tests pass `HEAVY_MS` (60 s) from the kit: thousands of pages take seconds alone and longer in a loaded full run. Other tests pass `60_000` directly; [`take-across-ten-render.test.ts`](../../src/pictures/take-across-ten-render.test.ts) notes it runs about a second alone and past 5 s on a busy machine. The highlight sweep runs in a `beforeAll` with `600_000`.

### Example

From [`shift-masked.test.ts`](../../src/games/make-ten-mover/shift-masked.test.ts):

```ts
it(`${stage}: before each part, in practice, in a check and after an unhelped miss; a check looks like practice`, async () => {
  const facts = factsForSkill(SKILL).map((f) => (f.kind === 'shift-ten' ? f.n : NaN));
  for (const w of WHENS) {
    // Kept as text: no page is held while the next is drawn.
    const first = masked(page(at(facts[0]!, stage, w)));
    for (const n of facts) {
      await nextTask();
      const other = masked(page(at(n, stage, w)));
      if (other !== first) expect(other, `${n} before part ${w.before} ${w.kind}${w.missed ? ' missed' : ''}`).toBe(first);
    }
  }
  // ...
}, HEAVY_MS);
```

## Prove every new test

Prove a new test before you rely on it: break the code it guards, run the test and see it go red, then put the code back and see it go green.

## The full suite

The full suite is sensitive to load: a test that passes alone can time out when several run at once. Run one full suite at a time, and run a failing file alone (`npx vitest run <file>`) before believing a timeout; a pass alone points to load, not the code.

## Workers

Outside CI, `npm test` runs on half the cores (`vite.config.ts`), so two or three runs can share a machine without timing out a test. A run with the machine to itself goes about a fifth faster with `npm test -- --maxWorkers=3` on 4 cores.
