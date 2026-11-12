# Heavy tests in happy-dom

A test is **heavy** when it draws and searches thousands of pages in happy-dom: every fact, at every stage, in practice and in a check. The shift tests ([`shift-hidden.test.ts`](../../src/games/make-ten-mover/shift-hidden.test.ts), [`shift-masked.test.ts`](../../src/games/make-ten-mover/shift-masked.test.ts)) and the highlight sweep ([`highlight-test-support.ts`](../../src/games/make-ten-mover/highlight-test-support.ts)) are heavy. A heavy test needs three things.

## Let each task end

happy-dom keeps each query's result behind a `WeakRef`. A `WeakRef` keeps what it holds alive until the task that made it ends. A test that draws and queries every page in one task keeps every page in memory; the highlight sweep reached gigabytes this way.

Make the test `async` and `await nextTask()` once per fact. `nextTask()` is a promise around `setTimeout(resolve, 0)`: the current task ends, and that fact's pages can be freed. It is in [`shift-test-support.ts`](../../src/games/make-ten-mover/shift-test-support.ts), with a copy in `highlight-test-support.ts`.

## Keep pages as strings

Hold a page as its markup, a string (`outerHTML`, or a helper that returns one, such as `masked()`), and compare strings with `toBe`. A string holds no element, so no page stays alive while the next is drawn. The highlight sweep goes further: it searches the markup text with regular expressions and queries no element.

## Give it a time limit

Vitest gives a test 5 s. Pass a longer limit as the last argument of `it`. The shift tests pass `HEAVY_MS` (60 s) from `shift-test-support.ts`: thousands of pages take seconds alone and longer in a loaded full run. Other heavy tests pass `60_000` directly. The highlight sweep runs in a `beforeAll` with `600_000`.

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
