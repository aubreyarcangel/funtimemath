# Clean TypeScript and Vite start, not reuse of afterschoolgames code

Status: accepted

## Context

The earlier project's code carries the structures the audit criticised: separate saves per game, streak-based advancement, maze wrappers. Reusing it risks keeping them.

## Decision

Start clean with TypeScript on Vite, as small tested modules, deployed as a static site on Vercel. No afterschoolgames code is copied. Ideas are ported: exposure floors and a real mastery bar, spaced review, the voice gate, and the recorded-voice pipeline.

## Consequences

- Early progress is slower than adapting existing code.
- Ported ideas are rewritten against the new skill model and tested.
- No code from the old project may be pasted in; reading it for ideas is fine.
