# Heavy tests in happy-dom

A test is **heavy** when it draws and queries many pages in happy-dom: every fact, at every stage, in practice and in a check. The shift tests ([`shift-hidden.test.ts`](../../src/games/make-ten-mover/shift-hidden.test.ts), [`shift-masked.test.ts`](../../src/games/make-ten-mover/shift-masked.test.ts)) and the highlight sweep ([`highlight-test-support.ts`](../../src/games/make-ten-mover/highlight-test-support.ts)) are heavy. Which of the three measures below a test needs depends on what it does.

## Let each task end

happy-dom keeps each query's result behind a `WeakRef`. A `WeakRef` keeps what it holds alive until the task that made it ends. A test that draws and queries every page in one task keeps every page in memory; the highlight sweep reached gigabytes this way.

When one test draws and queries thousands of pages, make it `async` and `await nextTask()` in its loop. The shift tests await it once per fact; the highlight sweep awaits it once per fact and stage. `nextTask()` is a promise around `setTimeout(resolve, 0)`: the current task ends, and the pages drawn before it can be freed. It is in [`shift-test-support.ts`](../../src/games/make-ten-mover/shift-test-support.ts), with a copy in `highlight-test-support.ts`.

Some tests draw and query fewer pages and pass with only a longer time limit: for example, the "move nothing" test in [`highlight.test.ts`](../../src/games/make-ten-mover/highlight.test.ts) holds each page as an element and never awaits `nextTask()`. The code gives no page count at which `nextTask()` becomes needed.

## Keep pages as strings when one is held

When a page must be held while others are drawn, such as the first fact's page compared with every other fact's, hold it as its markup, a string (`outerHTML`, or a helper that returns one, such as `masked()`), and compare strings with `toBe`. A string holds no element, so the held page does not keep its elements alive. `shift-masked.test.ts` does this. A test that looks at each page once and lets it go can keep it as an element: `shift-hidden.test.ts` searches each page with `numbersIn()` and still awaits `nextTask()` per fact.

The highlight sweep goes further: it searches markup text with regular expressions and queries no element itself. The renderers still query their own drawings, so the sweep still awaits `nextTask()`.

## Give it a time limit

Vitest gives a test 5 s. When a test can run longer, pass a longer limit as the last argument of `it`. The shift tests pass `HEAVY_MS` (60 s) from `shift-test-support.ts`: thousands of pages take seconds alone and longer in a loaded full run. Other tests pass `60_000` directly; [`take-across-ten-render.test.ts`](../../src/pictures/take-across-ten-render.test.ts) notes it runs about a second alone and past 5 s on a busy machine. The highlight sweep runs in a `beforeAll` with `600_000`.

## Example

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
