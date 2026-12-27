# funtimemath

A series of original maths games, played as a web app on an iPad, for two
children: one in kindergarten and one in grade 1. The games teach number sense
with ten frames, number bonds and making ten, informed by Greg Tang's publicly
taught approach and by learning science. The games are original; none recreates
his named puzzles.

The goal: children gain more mastery without being pushed far past their grade
level. Depth grows, number range does not.

## Status

Design settled. The shared skill model and mastery engine are built as pure,
tested TypeScript in `src/engine/` (see [docs/engine.md](docs/engine.md)). The
app is built: picker, hub, nine games (Flash frame, Bond builder, Make-ten mover,
Match maker, Steady scale, Many ways, Story boxes, Equal cuts and
Bridge builder) and the rest card (see
[docs/app.md](docs/app.md)).

`npm install`, then `npm test`, `npm run typecheck`, `npm run build`, `npm run dev`.

## Where to read
- [CONTEXT.md](CONTEXT.md): glossary. Read first; the other docs use these words.
- [docs/design.md](docs/design.md): the full settled design, evidence and its limits.
- [docs/adr/](docs/adr/): one short record per hard-to-reverse decision.
- [docs/app.md](docs/app.md): the app's modules, rules and an index of its interpretations; each interpretation is its own file in [docs/app/](docs/app/), named by its number.
- [docs/teaching/README.md](docs/teaching/README.md): how the games teach.
- [AGENTS.md](AGENTS.md): working rules for AI agents.

## First work

1. The shared skill model and mastery engine, as pure tested logic with no UI.
2. A throwaway Flash frame prototype to try on the iPad with the children.

The repo is private at github.com/aubreyarcangel/funtimemath. It deploys to
Vercel, connected by the owner.
