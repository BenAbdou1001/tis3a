---
name: review-issue
description: Find the open pull request for a tis3a issue ID and review it. Use when asked to review an issue (A1.2, W2.6, M3.1, C0.3 or #n).
---

# Review an issue

1. Resolve the issue: `issues/<app>/<ID>-*.md`; on GitHub `gh issue list --search "<ID> in:title"`.
2. Find its PR: `gh pr list --state open --search "<ID> in:title,body"` (or the PR that says `Refs #<n>`).
3. None found → tell the owner; several → ask which one.
4. Run the `review-pr` skill on it.
