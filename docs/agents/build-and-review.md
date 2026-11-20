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

- Work only in your own worktree, however short the round, and leave the primary checkout alone. Others share it, and a command run there moves it under them. The one exception is a reviewer putting it back after the `code-review` skill moved it (below), which restores what the others expect.
- Count CI's minutes. The plan has 2,000 runner-minutes a month. The costs are issue #113's estimate, made from runs of the workflow before it: the quick check about 5 a push, one full run of the long jobs about 80 (the measure 54, the walk 10, the flight check about 10), so the month holds about 25 full runs. The figures measured on this workflow go in that issue's pull request once CI runs again.
- What CI runs (`.github/workflows/ci.yml`). Every push to any branch runs `check` (typecheck, lint, tests, build), once for each commit: `check` runs for `push` only, and a pull request shows its branch's push run, which tests the branch as it is. The long jobs run once when a pull request is opened or marked ready, and for a later head only when asked: the measure of all 31 skills at the iPad sizes against `origin/main`, the measure at the phone sizes at every stage, the walk against `origin/main`, and the flight check at the iPad and phone sizes (each measure is split into shards, one job each; [measuring.md](measuring.md#the-flight)). The pull request's run tests GitHub's merge of the branch with `main`, not the branch alone, and a pull request with a merge conflict gets no such run at all: bring `main` into the branch (as for #111), then ask for its long jobs. The job **what the branch changes** decides first (`.github/scripts/changes.sh`, tested by `npm test`): when every file the branch changes against `origin/main` is a doc (under `docs/`, `.claude/` or `reference/`, or a `*.md` file anywhere) the long jobs are skipped, and its summary says why; the flight check runs only when the branch touches `src/flight/`, `src/app/`, `src/rewards/` or `tools/flight/`, or the top-level `package.json` or `package-lock.json`, which hold three.js's version (beyond the four paths of issue #113's comment, by the owner's decision of 2026-11-20).
- Ask for a later head's long jobs with a dispatched run: the GitHub tool `actions_run_trigger` on the workflow `ci.yml` and the branch, with the input `skills` set to a comma-separated list to measure (iPad and phone, one job each, no shards) and walk only those skills, without the flight check, or left empty for every long job. A dispatched run tests the branch as it is, and on a branch that changes only docs it starts no long job. Use it when changing CI or its scripts, rather than pushing to try them. GitHub may refuse a dispatch for a workflow or input that is not yet on the default branch (an open point of issue #113), so the first dispatch of a new one may only be possible after the merge.
- A job that never reached a runner ends within seconds, with no runner and no log, on a commit that passed before: it is the account's minutes or budget, not the code. Tell the owner, rely on local runs, and do not re-run the job; a re-run finds nothing more and costs tool calls.
- Read CI's full run once before the merge: the pull request's run, or the run dispatched for a later head. Read it with the GitHub tools: `actions_list` (`list_workflow_runs` filtered by the branch, then `list_workflow_jobs`), and `get_job_logs` with `return_content` for a job's report (the same report the job's summary shows a person). A measure job is red only on a new problem (the phone: on any problem), the walk job only on a walk that throws; both list the differences from `main`, and whether a difference is meant is yours to judge from them. Run the measure and the walk locally only for the skills and sizes you are working on. A full run takes about 12 minutes; run by hand, the full runs took about 9 to 18 minutes each and were run by the builder, again by the reviewer and planned a third time, which cost hours on one ticket (#107).
- Wait for CI by polling the GitHub tools between other work, or with a background command; a newer push to the branch cancels the older run still going, so read the run for the commit you mean.

## Several builders in one checkout

A cloud session is pinned to one branch, so up to five agents (this ran with five) can share one checkout instead of a worktree each. The rules above about worktrees then give way to these; each carries its reason.

- **Groundwork first, by one builder alone.** Do everything shared before the others start: engine ids and facts, registry stubs, names, places, tile colours, and marked empty blocks in the shared stylesheets and the voice catalogue. The builders after it then stay mostly in their own folders, so few edits can collide.
- **Give each builder its own files, and hand out in the brief anything that must be unique across them.** The numbered app notes are the case: the orchestrator named note 66 for one builder and 67 for the other before they started, and it worked. A number free for one builder is free for both, so the next free number cannot be left for each to take.
- **In a shared file, edit only your own lines and re-read the file just before each edit.** Another builder's edit lands between your read and your write, and an edit made from a stale read puts it back.
- **Commit by path, never `git add -A`.** `add -A` stages the others' half-done files into your commit. Push after every commit. If `index.lock` exists, another builder's git command holds it: wait and retry, and leave the file alone.
- **Run only your own test files and the shared ones you touched.** One named agent runs the full `npm run check`, alone, once the others have stopped: the suite is sensitive to load ([testing.md](testing.md#the-full-suite)), and a shared test can only be judged when nobody is mid-edit. Without that, two builders left two shared tests out of step with each other, and only the final full check found it.
- **A reviewer still takes its own detached worktree**, as under Setup. Use the `code-review` skill only when no builder is live in the primary checkout: it once moved that checkout (at effort `high`, see Reviewers), and a move would pull the files out from under the builders.
- **Each agent states in its report which model it ran as**, so the owner's rule on who implements ([AGENTS.md](../../AGENTS.md#who-does-what)) can be checked.

## Builders

- Read the ticket as your first step. A brief or a summary can disagree with the ticket; the ticket wins, because it is the spec the owner wrote.
- Push after every commit. A container can restart mid-task, and only pushed work is sure to survive it.
- Confirm a review's evidence before changing code for it: rerun its test, read the lines it names. Review findings can be wrong, and a fix for a wrong finding adds a bug.

## Reviewers

- Use the built-in `code-review` skill in every review round, whatever the diff's size; `mattpocock-skills:code-review` shares the name but is a different skill. A small diff can still hide a bug, and a round without the skill misses what it would have caught.
- Give the skill effort `low`. In about 22 runs `low` never moved the primary checkout, and in the runs with planted bugs it found every one; `high` moved it once in 5. Effort is not shown to be the cause.
- After the effort level, give a commit-id range, `<base-id>..<tip-id>`. The tip is `git rev-parse origin/<branch>`; the base is `git merge-base origin/main origin/<branch>` in round one, then the last commit already reviewed. The skill runs where your session started, and a `cd` does not change that; assume the primary checkout, so no target, a target built on `HEAD` or a path reviews the wrong thing.
- Before each run, note the primary checkout's branch with `git -C <primary> branch --show-current` (`<primary>` is the first path in `git worktree list`), and run it again after; it prints nothing when the checkout is detached. Once (at `high`) the skill checked out the range's tip there and left it.
- If it now prints nothing and `git -C <primary> rev-parse HEAD` is the tip id you gave the skill, put it back with `git -C <primary> checkout <branch noted before>`; git refuses if that would overwrite local changes. In any other case, such as HEAD elsewhere or detached before the run, leave it. Report a move either way.
- The skill does not say what it reviewed, so a "(none)" tells you nothing. Your own reading of the diff and your own breaks are the review.
- Verify each of the skill's findings before you report it: open the lines, run the case. Its findings have often been wrong (bad line numbers, claims that do not hold); the real findings came from reviewers running their own tests.
- Prove every new test yourself, by breaking the code it guards ([testing.md](testing.md#prove-every-new-test)). Do your own breaks rather than trust the builder's, because an independent review checks the builder's claims.
- Report findings and leave the branch as you found it: no edits, commits or pushes. The builder owns the branch; a reviewer's change is a change nobody reviewed.
- From round two on, review the commits added since the last round. Run the full review again when the new commits carry risk beyond themselves, such as a change to shared code or to a test's setup.

## Orchestrator

- A "ready" verdict ends the rounds. When a review says ready and its findings change only tests or records, put them in a follow-up ticket and go on to the pull request. Start another build round only for a finding that changes what a child sees or hears, or when the owner asks. A round costs most of an hour (one round for low-severity test gaps after a ready review took 48 minutes, #105), and such findings wait safely: what a child meets is the same with or without them.

- Before merging or cleaning up in the primary checkout, confirm that `git branch --show-current` prints its branch. If it prints nothing, the `code-review` skill has left it detached: check out its branch once `git status` shows nothing to lose and `git branch -r --contains HEAD` prints a branch. If that prints nothing, HEAD holds an unpushed commit: give it a branch name (`git branch <name>`), then check out the branch. A commit made while it is detached belongs to no branch.
