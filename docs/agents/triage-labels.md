# Triage Labels

This repo uses six triage labels: the five canonical roles the skills speak of, mapped below to the label strings in this repo's issue tracker, and `needs-owner`, which is this repo's own.

| Label in mattpocock/skills | Label in our tracker | Meaning                                  |
| -------------------------- | -------------------- | ---------------------------------------- |
| `needs-triage`             | `needs-triage`       | Maintainer needs to evaluate this issue  |
| `needs-info`               | `needs-info`         | Waiting on reporter for more information |
| `ready-for-agent`          | `ready-for-agent`    | Fully specified, ready for an AFK agent  |
| `ready-for-human`          | `ready-for-human`    | Requires human implementation            |
| `wontfix`                  | `wontfix`            | Will not be actioned                     |
| (none)                     | `needs-owner`        | Specified, but waiting on a decision only the owner can make |

`needs-owner` waits on the owner's decision; `ready-for-human` waits on a human's hands. Use `needs-owner` so an agent knows the next move is a question to the owner, not work.

When a skill mentions a role (e.g. "apply the AFK-ready triage label"), use the corresponding label string from this table.

Edit the right-hand column to match whatever vocabulary you actually use.
