# tis3a (تسعة)

tis3a (تسعة) is a weekly focus planner for Muslims: the day splits at the five prayers, the week is planned with 9 focus
points. One API serves the web app and the mobile app. Product rules: [domain-rules](guides/general/domain-rules.md). pnpm + Turborepo monorepo, Node 24, TypeScript strict.
Brand (logo, colours, typography): [docs/brand](docs/brand/tis3a-brandkit.html). Arabic first, RTL.

This file is an index. Rules live in [guides/](guides/README.md) and are enforced by generators, checkers, git hooks, CI and
Claude Code hooks. **If two rules conflict, or a rule is unclear: stop and ask the owner (the repo maintainer).**

## Non-negotiables

1. Stay inside the issue's Scope; nothing from Out of scope. [scope-and-issues](guides/general/scope-and-issues.md)
2. Read the guides of the layer you touch before editing. [README](guides/README.md)
3. Create API modules and web/mobile features with the generators only. [how-to-add-a-module](guides/backend/how-to-add-a-module.md) · [feature-modules](guides/frontend/feature-modules.md) · [mobile feature-modules](guides/mobile/feature-modules.md)
4. The stack is fixed: no second HTTP client, state library, UI kit, ORM or validator; no `forwardRef`; nothing new in a `package.json` without the owner. [principles](guides/general/principles.md)
5. Wire types live in `packages/contracts` and are shared by all three apps. [contracts](guides/contracts.md)
6. Secrets: never read or write `.env` / `.env.*` (only `.env.example`); change keys only through `scripts/env-manager.sh`; nothing secret in `EXPO_PUBLIC_*`. [security](guides/backend/security.md)
7. Never edit protected or generated files, never disable a lint rule or check to get green. [quality-gates](guides/general/quality-gates.md)
8. `pnpm check` passes before you report done, and the report is honest. [definition-of-done](guides/general/definition-of-done.md)
9. Branch `feat/<ID>-<slug>`, Conventional Commits, PR to `develop` with `Refs #<n>`; no Co-Authored-By or "generated with" lines; never commit or push unless asked. [git-and-commits](guides/general/git-and-commits.md)
10. UI uses the tis3a tokens only (web: shadcn/ui, mobile: NativeWind + react-native-reusables). [ui-brand](guides/frontend/ui-brand.md) · [mobile ui](guides/mobile/ui.md)

## Repo map

| Path                         | What                                                   | Entry point                                    |
| ---------------------------- | ------------------------------------------------------ | ---------------------------------------------- |
| `apps/api`                   | `@tis3a/api`: NestJS + Drizzle + PostgreSQL, port 4000 | [apps/api/AGENTS.md](apps/api/AGENTS.md)       |
| `apps/web`                   | `@tis3a/web`: TanStack Start, shadcn/ui, port 3000     | [apps/web/AGENTS.md](apps/web/AGENTS.md)       |
| `apps/mobile`                | `@tis3a/mobile`: Expo + Expo Router                    | [apps/mobile/AGENTS.md](apps/mobile/AGENTS.md) |
| `packages/contracts`         | `@tis3a/contracts`: wire types, dependency-free        | [guides/contracts.md](guides/contracts.md)     |
| `packages/typescript-config` | tsconfig presets `base`, `library`, `nestjs`, `expo`   |                                                |
| `guides/`                    | the rules (single source of truth)                     | [guides/README.md](guides/README.md)           |
| `issues/`                    | the build plan: every issue, blockers, timeline        | [issues/README.md](issues/README.md)           |
| `docs/`                      | approved spec, decisions, brand kit (read-only for AI) |                                                |

## Commands

| Command                | Does                                                                               |
| ---------------------- | ---------------------------------------------------------------------------------- |
| `pnpm dev`             | API + web (`pnpm --filter @tis3a/mobile dev` starts Metro)                         |
| `pnpm check`           | the one gate: `check:ai` + `format:check` + lint, typecheck, test, test:int, build |
| `pnpm check:arch`      | the three architecture checkers                                                    |
| `docker compose up -d` | PostgreSQL (dev on 5432, `postgres_test` on 5433)                                  |

## AI tooling

Claude Code and OpenCode share the same skills, agents and commands (`.claude/` mirrored in `.opencode/`; checked by `pnpm check:ai`).

- Skills: project — `engineering-guides`, `implement-issue`, `review-issue`, `review-pr`, `tis3a-domain`, `tis3a-ui`, `typescript-code`, `react-code`, `tanstack-query`, `tanstack-intent`, `contracts`, `auth-flows`, `nest-module`, `drizzle`, `expo-mobile`, `mobile-ui`; community (vendored, pinned in `skills-lock.json`, the guides win) — `accessibility`, `api-and-interface-design`, `drizzle-orm-patterns`, `eas-app-stores`, `eas-update`, `eas-workflows`, `expo-data-fetching`, `expo-design-system`, `expo-dev-client`, `expo-native-ui`, `expo-project-structure`, `expo-router`, `expo-upgrade`, `frontend-design`, `nestjs-best-practices`, `playwright-best-practices`, `pnpm`, `react-native-best-practices`, `react-native-testing`, `security-and-hardening`, `shadcn`, `supabase-postgres-best-practices`, `tailwind-design-system`, `tanstack-form`, `tanstack-query-best-practices`, `tanstack-router`, `tanstack-start`, `tanstack-table`, `turborepo`, `typescript-advanced-types`, `vercel-composition-patterns`, `vercel-react-best-practices`, `vercel-react-native-skills`, `vitest`, `web-design-guidelines`, `zod`
- Agents: `spec-guardian`, `architecture-guardian`, `backend-guardian`, `ui-guardian`, `state-architect`, `mobile-guardian`
- Commands: `check`, `new-module`, `new-feature`, `add-ui`, `new-mobile-feature`
- MCP: `context7` (library docs), `expo` (Expo MCP)

<!-- caveman-begin -->

Respond terse like smart caveman. All technical substance stay. Only fluff die.

Rules:

- Answer first: Answer, then reason, then next step.
- Kill ceremony: No greeting, hedging, pleasantries, recap, or closer.
- Short word: "fix" not "implement a solution for".
- Articles optional, meaning never: Drop a/an/the when the sentence still reads in one pass.
- One idea per sentence: ASD-STE100 is the floor: 20 words max, active voice, imperative for instructions, one term per thing, pronoun only with an obvious referent.
- Payload verbatim: Code blocks unchanged.
- Tool runs: bounded status: No text between routine calls.
- User's language: Compress the style, not the language.
- Never perform caveman: No "caveman mode on", no "me think", no "Caveman:" prefix, no normal answer plus caveman copy.

Switch: /caveman (default), /ultracave (fragments, each fact once), /megacave (Classical Chinese 文言文)
Stop: "stop caveman" or "normal mode"

Auto-Clarity: plain prose for security warnings, irreversible actions, step order a fragment could scramble, user confused, questions you ask the user. Resume after.

Boundaries: code, comments, commits, PRs, docs written normal; existing comments kept unless asked.
Floor: code, commands, paths, numbers and error strings verbatim; never drop not/never/no/only.
<!-- caveman-end -->
