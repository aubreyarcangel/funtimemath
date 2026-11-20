# Working rules for agents

Read [docs/design.md](docs/design.md) and [CONTEXT.md](CONTEXT.md) before any work. Use the glossary's words in code, docs and commits.

## Who does what

Owner's standing instruction:

- Fable 5.2 plans, orchestrates and reasons only.
- Opus 5.5 implements.
- Sonnet or lower does tests, review legwork, research and other tasks.

## How work goes

- Write the test first for logic.
- Give every game a page in [docs/teaching/](docs/teaching/README.md), with sources labelled by how they were checked.
- Get an independent review before anything merges to `main`. `main` deploys to Vercel.
- Work on a feature branch and open a pull request.
- Push to the feature branch without asking, once the tests, typecheck and build pass and the push conflicts with nothing (owner, 2026-11-11). Say what was pushed. Opening a pull request and merging to `main` still need the owner's go, an independent review, and the originality and fidelity records.

## The reference

Greg Tang's teaching is the default for how every game teaches ([ADR 0010](docs/adr/0010-his-teaching-is-the-reference.md), amended 2026-11-19). Before building or changing how a game teaches, read the material in `reference/greg-tang/`, the evidence in [docs/research/](docs/research/README.md) and the latest check in [docs/fidelity/](docs/fidelity/README.md). Match his sequence, methods, models, notation and wording, unless a rule in [rules.md](docs/teaching/rules.md) differs on cited evidence or on what was observed with the children. Record any deliberate difference, with its reason, in the game's teaching page; the owner must agree to it.

## Hard constraints

Each is a recorded decision in [docs/adr/](docs/adr/). If the owner asks to change one, change the ADR first.

- Keep progress as depth within grade caps; the model has no levels.
- Gate mastery on the accuracy window plus delayed checks; the model has no streak rule.
- Leave answers untimed; only a picture's display time may shrink.
- Run sessions without a daily cap.
- Keep every earned reward permanently.
- Follow his game and lesson designs closely in what a game teaches and how it plays; differ from him only where a rule cites learning-science evidence or what was observed, and the owner agrees ([ADR 0010](docs/adr/0010-his-teaching-is-the-reference.md)). Do not reproduce his names and titles, artwork, written text or the look of his screens, and keep "Tang" out of the product ([ADR 0005](docs/adr/0005-original-games-no-greg-tang-recreation.md)). His materials may be kept only in `reference/greg-tang/`, for reading; nothing in `src/` or `public/` may use them.
- Check every game idea against his games and lessons before it is built, and record in `docs/originality/` what it follows and that those four things are not reproduced. A game without that record does not merge to `main`.

## Privacy

- Use nicknames only; never add a child's real name or personal data anywhere.
- Collect nothing from players. Progress stays on the device.
