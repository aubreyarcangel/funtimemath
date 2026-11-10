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
- Push only after the owner says go for that push.

## Hard constraints

Each is a recorded decision in [docs/adr/](docs/adr/). If the owner asks to change one, change the ADR first.

- Keep progress as depth within grade caps; the model has no levels.
- Gate mastery on the accuracy window plus delayed checks; the model has no streak rule.
- Leave answers untimed; only a picture's display time may shrink.
- Run sessions without a daily cap.
- Keep every earned reward permanently.
- Write original games and art; never copy Greg Tang's materials, names or worksheet layouts, and keep "Tang" out of the product.

## Privacy

- Use nicknames only; never add a child's real name or personal data anywhere.
- Collect nothing from players. Progress stays on the device.
