# Working rules for agents

Read [docs/design.md](docs/design.md) and [CONTEXT.md](CONTEXT.md) before any work. Use the glossary's words in code, docs and commits.

## Who does what

Owner's standing instruction:

- Fable 5.2 plans, orchestrates and reasons only.
- Opus 5.5 implements.
- Sonnet or lower does tests, review legwork, research and other tasks.

Launch these roles from their definitions in [.claude/agents/](.claude/agents/): `builder`, `reviewer`, `checker`.

## How work goes

- Write the test first for logic.
- Measure every visual change with `npm run measure`, against `main` with `--base`; CI runs the full measure only for a pull request or when asked ([docs/agents/measuring.md](docs/agents/measuring.md)).
- Prove a change meant to leave the games as they are (a refactor) with the walk against `origin/main`; CI runs it only for a pull request or when asked ([docs/agents/walking.md](docs/agents/walking.md)).
- Before writing or changing a test, read [docs/agents/testing.md](docs/agents/testing.md): take plan steps, runner walks and a child's saved state from its test kit, and follow its rules for a test that draws many pages in happy-dom.
- Give every game a page in [docs/teaching/](docs/teaching/README.md), with sources labelled by how they were checked.
- Before building or reviewing a branch, read [docs/agents/build-and-review.md](docs/agents/build-and-review.md).
- Before adding a game or a skill, read [docs/agents/adding-a-game.md](docs/agents/adding-a-game.md).
- Get an independent review before anything merges to `main`. `main` deploys to Vercel.
- Run `npm run check` (typecheck, lint, tests, build); CI runs the same four on every push ([docs/agents/build-and-review.md](docs/agents/build-and-review.md#both)). Turn a rule off in `.oxlintrc.json` only with its reason beside it.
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

## Agent skills

The skills in [.claude/skills/](.claude/skills/) are copied from mattpocock/skills so every session has them. Use `pr` for every pull request body.

### Issue tracker

Issues live in this repo's GitHub Issues. See `docs/agents/issue-tracker.md`.

### Triage labels

Six labels: the five defaults (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) and `needs-owner`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `CONTEXT.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
