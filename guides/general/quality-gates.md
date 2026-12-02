# Quality gates

## The one gate

`pnpm check` = `pnpm check:ai` + `pnpm format:check` + `turbo run lint typecheck test test:int build`. It runs in
`.github/workflows/ci.yml` on every PR to `develop`, with a Postgres service for `test:int`.

| Gate           | What it enforces                                                                     |
| -------------- | ------------------------------------------------------------------------------------ |
| `check:ai`     | guides, AGENTS/CLAUDE files, skills/agents/commands mirrors, hooks, MCP config agree |
| `format:check` | Prettier (root `.prettierrc.json`, per-app overrides)                                |
| `lint`         | oxlint `--type-aware` + each app's `check-architecture.mjs`                          |
| `typecheck`    | `tsc --noEmit`, strict                                                               |
| `test`         | api: Vitest unit · web: Vitest + RTL + MSW · mobile: jest-expo + RNTL + msw          |
| `test:int`     | api repositories and flows against a real `*_test` database                          |
| `build`        | api (nest), web (vite), contracts (tsc)                                              |

`.githooks/pre-commit` runs the fast part (check:ai, format, oxlint on staged files, check:arch, secret scan).

## Never

- Disable a lint rule, a checker rule, a test or a hook to get green.
- Edit generated or protected files (list: `.claude/hooks/protected.mjs`).
- Mark a test `.skip` / `.only` in a PR.

## Product metrics to instrument (PostHog)

`signed_in`, `onboarding_completed`, `plan_saved`, `session_saved`, `day_closed`, `close_shared`, `week_wrapped`,
`habit_checked`, `reminder_opened`. No other event without the owner (NFR-12).
