# Measurements for Interpretation 63: Small screens accepted on a phone

Measured for [Interpretation 63](../63-small-screens-accepted-on-a-phone.md) (issue #108), in Chromium at device scale 2 (an iPhone 16 is 3), on branch `claude/108-too-small`, 2026-11-15, with `npm run measure -- --all --phone --stages all`. Not checked on a real phone or in Safari. Each size is one counter's diameter in px, the same in every state reached and in both worlds; within 100 a small ten's counter.

| Screen | Skills | Stages | Size | Inset | Measured |
| --- | --- | --- | --- | --- | --- |
| Adding across 10, all three ways | g1-add-across-10, g1-add-across-10-other-way, g1-add-across-10-five-and-five | counters, blank, numerals | 852 × 283 | 21 | counter 7.73 |
| Match maker within 20 (the question and the same pair) | g1-compare-to-20 | counters | 852 × 283 | 21 | counter 9.31 |
| Two ten frames | k-teens | numerals | 852 × 283 | 21 | counter 8.89 |
| Two ten frames | g1-see-to-20 | numerals, missing | 852 × 283 | 21 | counter 8.89 |
| Shifting a ten | g1-shift-a-ten | numerals | 393 × 659 | 34 | small ten 5.86 |
| Shifting a ten | g1-shift-a-ten | numerals | 393 × 852 | 34 | small ten 5.33 |
| Adding across the next ten, subtracting within 100 | g1-add-across-next-ten, g1-subtract-within-100 | numerals | 393 × 852 | 34 | small ten 5.94 |
| Ten frames to 100 | k-see-21-to-50, k-see-51-to-100 | counters, blank | 393 × 659 | 34 | counter 10.63 |

With these on the list, the run reports no problem (exit 0).
