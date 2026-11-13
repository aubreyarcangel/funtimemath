# Building and reviewing a branch

A **builder** makes the change a ticket asks for, on a feature branch. A **reviewer** checks that branch independently before anything merges to `main`. These rules were learned in practice; each carries its reason, so you can apply it to a case it does not name.

## Setup

A brief gives the ticket, the branch and what is particular to the task; the rest is here. Run the `git worktree` commands from the primary checkout; they leave its files and branch as they are. Put the worktree beside the primary checkout, in the folder the brief names or else `wt-<ticket>` (builder) or `wt-<ticket>-review` (reviewer).

- Builder: make a new branch from `origin/main`, with `--no-track` so it pushes to its own name and never to `main`: `git fetch origin main && git worktree add --no-track -b <branch> ../<folder> origin/main`. Push first with `git push -u origin <branch>`, then with `git push`.
- Reviewer: make your own worktree detached at the branch's head: `git fetch origin <branch> && git worktree add --detach ../<folder> origin/<branch>`. Another worktree may hold the branch name, and git refuses to check out a branch another worktree holds.
- Run `npm ci` in the worktree when the task runs code.
- Reach GitHub through the GitHub tools.
- Leave opening the pull request to the orchestrator.
- Push without `--force`: add commits on top of what is already pushed.
- At the end, a reviewer removes its worktree (`git worktree remove ../<folder>`); a builder says that its worktree remains.
- Report the result first, then each check you ran with its result, then what you did not verify.

## Both

- Work only in your own worktree, however short the round, and leave the primary checkout alone. Others share it, and a command run there (the `code-review` skill checks out) moves it under them.

## Builders

- Read the ticket as your first step. A brief or a summary can disagree with the ticket; the ticket wins, because it is the spec the owner wrote.
- Push after every commit. A container can restart mid-task, and only pushed work is sure to survive it.
- Confirm a review's evidence before changing code for it: rerun its test, read the lines it names. Review findings can be wrong, and a fix for a wrong finding adds a bug.

## Reviewers

- Use the built-in `code-review` skill in every review round, whatever the diff's size; `mattpocock-skills:code-review` shares the name but is a different skill. A small diff can still hide a bug, and a round without the skill misses what it would have caught.
- Name the skill's target after the effort level: `origin/<branch>` for the whole branch (round one); a commit id, or a range such as `<first-new-commit>~1..origin/<branch>`, for a later round's new commits. Use only branch names, commit ids and absolute paths. The skill likely resolves its target in the primary checkout rather than your worktree, so no target, a target built on `HEAD` or a relative path sees an empty diff there and returns "(none)".
- After the skill, compare the files it reviewed with `git diff --stat origin/main...origin/<branch>` (or the round's range), and confirm `HEAD` is still `origin/<branch>`. When they match, a "(none)" means no findings.
- Verify each of the skill's findings before you report it: open the lines, run the case. Its findings have often been wrong (bad line numbers, claims that do not hold); the real findings came from reviewers running their own tests.
- Prove every new test yourself, by breaking the code it guards ([testing.md](testing.md#prove-every-new-test)). Do your own breaks rather than trust the builder's, because an independent review checks the builder's claims.
- Report findings and leave the branch as you found it: no edits, commits or pushes. The builder owns the branch; a reviewer's change is a change nobody reviewed.
- From round two on, review the commits added since the last round. Run the full review again when the new commits carry risk beyond themselves, such as a change to shared code or to a test's setup.
