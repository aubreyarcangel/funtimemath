# Original games; no recreation of Greg Tang's named puzzles or branding

Status: accepted. Amended twice on 2026-11-11: his materials may be kept in the repo as reference (see "Reference materials"); and his game designs may be followed closely (see "How close a game may be"). On 2026-11-19 one reason for a difference was added there, following the amendment to ADR 0010; nothing else changed.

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

### How close a game may be

Owner decision, 2026-11-11, later the same day: "I'm okay with borrowing his designs ... His methods are tried and true. So why try to reinvent the wheel here?" The owner's concern is that a game made different from his on purpose teaches less well than his does.

So the earlier line in this ADR, which kept every game's play and screen away from his, is withdrawn. What replaces it:

- **May follow his closely**: what a game teaches, how it plays (what the child is shown, what they do, in what order, what counts as right), the sequence of strategies and difficulties, the models and standard notation, and the words said to the child. Where one of his games or lessons shows a way of playing a skill, ours may play it the same way. This is the default, under [ADR 0010](0010-his-teaching-is-the-reference.md).
- **Still not reproduced**: his names and titles (of games, puzzles, modes), his artwork and characters, his written text and worksheet pages copied as they are, and the look of his screens (their colours, type, arrangement and decoration). A game of ours is drawn in our own world, with our own name, and is not a copy of one of his screens with the name changed.
- **No claim of connection**: his name stays out of the product, and nothing suggests he made or approves it.
- A design choice is never made *in order to be different from his*. If ours differs, the reason is something else (the child's own world, untimed answers, a rule elsewhere in this repo, or, since 2026-11-19, learning-science evidence under [ADR 0010](0010-his-teaching-is-the-reference.md) as amended), and the game's teaching page says so.

The originality pages in `docs/originality/` now record two things per game: which of his games or lessons it follows and how closely, and that the four things above are not reproduced. Their earlier "keep away from" notes about play (for example a bond filled in order, or each number used once) no longer apply; their notes about names, artwork and the look of a screen still do.

## Consequences

- Design docs may credit him as a source of ideas (see docs/design.md); the product, its code and its text do not.
- Agents must not copy his materials anywhere except `reference/greg-tang/`, and must not reproduce them in the product.
- Game ideas are checked against his games and lessons before they are built, to follow how he plays the skill and to make sure his names, artwork, text and the look of his screens are not reproduced. The check is written down in `docs/originality/`, one page per game.
- A game whose check is missing or incomplete does not merge to `main`.
