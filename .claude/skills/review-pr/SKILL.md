---
name: review-pr
description: Review a tis3a pull request against its issue, the guides and the gate, then submit one GitHub review. Use only when asked to review a PR.
---

# Review a pull request

## 1. Gather

- `gh pr view <n>`, `gh pr diff <n>`, `gh pr checks <n>`.
- The linked issue (`Refs #<n>`) and its file in `issues/`: Scope, Out of scope, Acceptance criteria.
- The guides of every app the diff touches.

## 2. Check, in this order

1. **Scope**: everything in the diff is in Scope; nothing from Out of scope; no unrelated refactors (`spec-guardian`).
2. **Acceptance criteria**: each one is met and has a test that would fail without the change.
3. **Correctness of product rules** against [domain-rules](../../../guides/general/domain-rules.md): 9 points, block windows, timer arithmetic,
   streak forgiveness, week alignment, time zones.
4. **Architecture**: layers, barrels, thin routes/screens, generators used, contracts updated with every consumer
   (`architecture-guardian`, `backend-guardian`, `mobile-guardian`).
5. **Security**: every repository call filtered by `userId`, an isolation test per endpoint, no secrets, no tokens in JS/AsyncStorage.
6. **UI**: brand tokens only, RTL logical classes, copy in the catalogue and calm, states (pending/error/empty/success), accessibility
   (`ui-guardian`, `state-architect`).
7. **Gate**: CI green; no disabled rules, skipped tests or edits to protected files.

## 3. Report

One review with concrete findings: `file:line` — what is wrong — the rule (guide link) — the fix. Severity: **must fix** (blocks merge),
**should fix**, **nit**. Submit with `gh pr review <n> --comment` or `--request-changes`; never `--approve` and never merge (the author
squash-merges after the owner's approval).
