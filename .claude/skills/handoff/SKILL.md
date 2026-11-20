---
name: handoff
description: Compact the current conversation into a handoff document for another agent to pick up.
argument-hint: "What will the next session be used for?"
disable-model-invocation: true
---

<!-- Local to this repo, not in mattpocock/skills: keep this step if the skill is re-copied. -->
First, save every local branch, because cloud containers are reclaimed and a local-only branch is lost with them. List branches with no upstream or with commits not on it: `git for-each-ref --format='%(refname:short) %(upstream:short) %(upstream:track)' refs/heads` and `git worktree list`. Push each one, or decide to discard it. In the handoff, name every branch the next session needs, with its remote name, and every branch left unpushed or discarded, with why. Done when every local branch is either on the remote or named in the handoff as discarded.

Write a handoff document summarising the current conversation so a fresh agent can continue the work. Save to the temporary directory of the user's OS - not the current workspace.

Include a "suggested skills" section in the document, naming which skills the next agent should call the Skill tool for.

Do not duplicate content already captured in other artifacts (specs, plans, ADRs, issues, commits, diffs). Reference them by path or URL instead.

Redact any sensitive information, such as API keys, passwords, or personally identifiable information.

If the user passed arguments, treat them as a description of what the next session will focus on and tailor the doc accordingly.
