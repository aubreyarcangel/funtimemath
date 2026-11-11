# Original games; no recreation of Greg Tang's named puzzles or branding

Status: accepted. Amended 2026-11-11: his materials may be kept in the repo as reference (see "Reference materials").

## Context

The design is informed by Greg Tang's publicly taught approach. His puzzles, worksheets and name are his work and brand.

Two checks depend on his materials: that no game recreates one of his named puzzles, and that the games teach the way he teaches. Neither can be done from memory or from public search results, and an agent in a cloud session cannot reach his sites or community. Until this amendment the materials could not be kept in the repo, so the first check was never recorded and was skipped for Make-ten mover.

## Decision

All games, art and text are original. Ten frames, number bonds, make-10 and bar models are generic pedagogy and may be used. His named puzzles and worksheet layouts are not recreated, and "Tang" does not appear in the product.

### Reference materials

Owner decision, 2026-11-11: his materials (transcripts, puzzle pack pages, screenshots and notes from his community) may be kept in the repo, for reading only, so that the two checks can be done and repeated.

- They live in `reference/greg-tang/` and nowhere else.
- Nothing in `src/`, `public/` or the built site may import, copy, link to or quote them. The product stays original.
- They remain his work. They are kept for private study and comparison, not for distribution.
- The repo is private. It must not be made public, and the folder must not be shared outside it, while the materials or their history are in it. Remove them from the history first.
- Material from his paid community is shared by the owner under the owner's own membership; agents do not fetch it.

## Consequences

- Design docs may credit him as a source of ideas (see docs/design.md); the product, its code and its text do not.
- Agents must not copy his materials anywhere except `reference/greg-tang/`, and must not reproduce them in the product.
- Game ideas must be checked against his named puzzles before they are built. The check is written down in `docs/originality/`, one page per game: what was compared, against which material, and the verdict.
- A game whose check is missing or incomplete does not merge to `main`.
