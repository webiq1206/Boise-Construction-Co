---
name: Applying a single unmerged PR
description: How to apply exactly one GitHub PR to the workspace without dragging in other main commits.
---
When asked to apply only one PR that is not yet merged, do not merge the PR head: its branch can be based on newer main commits the workspace lacks, and a merge silently brings those in too.

**Why:** A merge of a PR head once pulled three unrelated pricing commits into the workspace and had to be reset.

**How to apply:** Check `git merge-base --is-ancestor <pr-base> HEAD` (exit 0 = included). If not included, confirm the PR's files are identical between HEAD and the PR base, then cherry-pick the PR's own commits with `-x` and compare the resulting patch to `git diff <pr-base> <pr-head>`.
