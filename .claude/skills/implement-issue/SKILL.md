---
name: implement-issue
description: Implement a tis3a issue end to end: read it, check its blockers, plan, branch, build with the generators, test, run the gate, report. Use when asked to implement, build or work on an issue (A1.2, W2.6, M3.1, C0.3 or #n).
---

# Implement an issue

## 1. Read before planning

1. Open the issue: `issues/<app>/<ID>-*.md` (index `issues/README.md`) and, when it exists, the GitHub issue (`gh issue view <n>`).
2. Check **Blocked by**: every blocker must be merged on `develop` (`git log --oneline origin/develop | grep <ID>` or its PR state).
   A blocker that is not merged → stop and tell the owner.
3. Note **Scope**, **Out of scope**, **Acceptance criteria**, **PRD refs**. Nothing outside Scope is built, even when it looks related.
4. Detect the app from the ID: `A` api, `W` web, `M` mobile, `C` cross-app. Load `engineering-guides` and read the guides of that app,
   plus [domain-rules](../../../guides/general/domain-rules.md) for any product rule.
5. Anything ambiguous, or a rule in the issue that conflicts with a guide → ask the owner before writing code.

## 2. Plan

Write a short plan in the conversation: files to create (through the generator), endpoints/screens, rules, tests mapped to each acceptance
criterion. Keep it to what the issue asks.

## 3. Branch

`git switch develop && git pull && git switch -c feat/<ID>-<slug>` (slug from the issue title, kebab-case, ≤ 40 chars).

## 4. Build

- API module: `pnpm --filter @tis3a/api new:module <name> [--scope public] [--no-table]`, then replace placeholders
  (skill `nest-module`). Tables → `pnpm --filter @tis3a/api db:generate`.
- Web feature: `pnpm --filter @tis3a/web new:feature <name>`; routes stay thin (skill `react-code`).
- Mobile feature: `pnpm --filter @tis3a/mobile new:feature <name>`; screens stay thin (skill `expo-mobile`).
- Wire types change in `packages/contracts` in the same branch, with every consumer (skill `contracts`).
- UI primitives only through `pnpm --filter @tis3a/web exec shadcn add <name>` (web) or the reusables CLI (mobile).
- Copy goes into the Arabic catalogue of the app (`src/shared/i18n/ar.ts`).

## 5. Test

Each acceptance criterion gets at least one test. API: unit specs mirror `src/`, repositories and flows in `test-int/`, an isolation test
per endpoint. Web/mobile: mappers, helpers, each state of each screen. Time-dependent behaviour with a fixed clock.

## 6. Gate

`pnpm check` (format, check:ai, lint + architecture, typecheck, unit, integration, build). Then `/check` to run the guardians on the diff.
Fix everything; never disable a rule, skip a test or edit a protected file to get green.

## 7. Report

- What was built, per acceptance criterion, with the test that proves it.
- What was **not** done and why (with the issue that should do it).
- Anything you noticed outside scope → proposed as a new issue, not done.
- Commit, push and PR **only when the owner asks**: Conventional Commit, PR to `develop` with `Refs #<n>`, no attribution lines
  ([git-and-commits](../../../guides/general/git-and-commits.md)).
