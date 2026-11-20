// @vitest-environment happy-dom
// Rule book (docs/teaching/rules.md), held in this file: R49, R131: the highlight before a move shows only where
// it may, and gives nothing away (the sweep: highlight-test-support.ts; the rest: highlight.test.ts).
import { describeSweep } from './highlight-test-support';

describeSweep(['g1-subtract-across-10', 'g1-subtract-from-ten', 'g1-shift-a-ten']);
