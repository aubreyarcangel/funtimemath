# funtimemath

A series of original maths games, played as a web app on an iPad, for two
children: one in kindergarten and one in grade 1. The games teach number sense
with ten frames, number bonds and making ten, informed by Greg Tang's publicly
taught approach and by learning science. The games are original; none recreates
his named puzzles.

The goal: children gain more mastery without being pushed far past their grade
level. Depth grows, number range does not.

## Status

Design settled. Nothing is built. This repository holds design documents only:
no application code, no package.json.

## Where to read
- [CONTEXT.md](CONTEXT.md): glossary. Read first; the other docs use these words.
- [docs/design.md](docs/design.md): the full settled design, evidence and its limits.
- [docs/adr/](docs/adr/): one short record per hard-to-reverse decision.
- [docs/teaching/README.md](docs/teaching/README.md): how the games teach.
- [AGENTS.md](AGENTS.md): working rules for AI agents.

## First work

1. The shared skill model and mastery engine, as pure tested logic with no UI.
2. A throwaway Flash frame prototype to try on the iPad with the children.

The repo is private at github.com/aubreyarcangel/funtimemath. It deploys to
Vercel, connected by the owner.
