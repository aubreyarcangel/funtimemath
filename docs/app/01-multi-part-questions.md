# Interpretation 1: Multi-part questions

1. **Multi-part questions (owner decision).** Each part gets its own first try and, on a helped question, its own fix. A question with two parts (how many, then how many more) is first-try correct only if every part was right on its first try. `secondTryCorrect` is false only if some part's fix was wrong. This agrees with the engine, which takes one `firstTryCorrect` per item and does not look at `expected`.
