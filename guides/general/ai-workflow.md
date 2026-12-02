# AI environment: how it works and how to change it

The repo is set up so **any AI assistant** (Claude Code, OpenCode, Copilot) is steered, and checked, by the same rules without the
developer doing anything. Humans follow the same guides; the checkers, git hooks and CI do not care who typed.

## 1. One source of truth

```
guides/**                            the ONLY place project rules are written
   ^ linked by
AGENTS.md, apps/*/AGENTS.md          entry points: non-negotiables + "which guide for which task"
CLAUDE.md files                      exactly "@AGENTS.md"
.github/copilot-instructions.md      points Copilot at AGENTS.md and guides
.claude/ and .opencode/              agents, commands, skills (mirrored)
scripts/check-ai-environment.mjs     checks all of the above agree
apps/*/scripts/check-architecture.mjs encode the mechanical rules; their messages cite the guide
```

## 2. Precedence when sources disagree

1. Security, correctness and accessibility rules.
2. The owner's explicit instruction in the conversation.
3. The issue (Scope, Out of scope, Acceptance criteria) and [domain-rules](domain-rules.md).
4. The stack guides (`guides/backend`, `guides/frontend`, `guides/mobile`, `guides/contracts.md`), then `guides/general`.
5. The project skills (short forms of the guides; a disagreement is a bug: report it).
6. **Vendored community skills** (generic advice from upstream: they never override 1–5).
7. Existing code (evidence of intent, not an authority).

A real contradiction is never resolved silently: stop, tell the owner, fix the document.

## 3. What runs automatically

| Mechanism                           | When                          | Effect                                                                                                                                                                                                                                                |
| ----------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AGENTS.md` / `CLAUDE.md`           | every session                 | non-negotiables and the guide map are in context                                                                                                                                                                                                      |
| `SessionStart` hooks                | start, resume, clear, compact | print `.claude/context.md` and the TanStack Intent skill catalogue                                                                                                                                                                                    |
| `.claude/hooks/guard.mjs`           | before Write/Edit             | blocks protected and generated paths (list: `.claude/hooks/protected.mjs`)                                                                                                                                                                            |
| `.claude/hooks/bash-guard.mjs`      | before every shell command    | denies secret reads, writes to protected paths, `--no-verify`, force-push, pushes to `develop`/`staging`/`prod`, `gh pr merge`; asks before dependency changes, skills changes, destructive DB commands, production EAS, `shadcn init/apply/--preset` |
| `.claude/hooks/guide-context.mjs`   | before Read/Edit              | names the guides that govern the file (map: `.claude/hooks/paths.mjs`)                                                                                                                                                                                |
| `.claude/hooks/arch-check.mjs`      | after Write/Edit              | Prettier, oxlint and the app's architecture checker on the edited file; the AI checker when guides/skills change                                                                                                                                      |
| `.claude/settings.json` permissions | always                        | denies reading/editing `.env*`; pre-approves read-only and gate commands                                                                                                                                                                              |
| git `pre-commit` / `commit-msg`     | every commit                  | check:ai, format, oxlint on staged files, check:arch, secret scan / Conventional Commits, no attribution lines                                                                                                                                        |
| CI (`.github/workflows/ci.yml`)     | every PR to `develop`         | `pnpm check` with Postgres                                                                                                                                                                                                                            |

## 4. Agents, commands, project skills

| Kind              | Name                                           | Purpose                                                                              |
| ----------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------ |
| Agent (read-only) | `spec-guardian`                                | diff vs the issue's Scope / Out of scope / acceptance criteria                       |
|                   | `architecture-guardian`                        | cross-app boundaries, contracts, fixed stack, generators                             |
|                   | `backend-guardian`                             | api layers, tiers, wiring, exceptions, Drizzle, isolation                            |
|                   | `ui-guardian`                                  | brand tokens, typography, RTL, light/dark, accessibility (web)                       |
|                   | `state-architect`                              | where state and data fetching belong (web + mobile)                                  |
|                   | `mobile-guardian`                              | thin screens, barrels, secure storage, `EXPO_PUBLIC_*`, fixed stack (mobile)         |
| Command           | `/check`                                       | the full gate plus the guardians                                                     |
|                   | `/new-module <name>`                           | API module through the generator                                                     |
|                   | `/new-feature <name>`                          | web feature through the generator                                                    |
|                   | `/new-mobile-feature <name>`                   | mobile feature through the generator                                                 |
|                   | `/add-ui <name>`                               | shadcn primitive through the pinned CLI                                              |
| Skill             | `engineering-guides`                           | which guide (and which community skill) for which task                               |
|                   | `implement-issue`, `review-issue`, `review-pr` | the issue workflow end to end                                                        |
|                   | `tis3a-domain`                                 | the product rules (prayers, blocks, 9 points, timer, streaks) in short form          |
|                   | `tis3a-ui`                                     | the brand kit in short form                                                          |
|                   | `typescript-code`, `react-code`                | [typescript](../frontend/typescript.md), [react](../frontend/react.md) in short form |
|                   | `tanstack-query`, `tanstack-intent`            | the data layer; loading the package-shipped TanStack skills                          |
|                   | `contracts`                                    | changing a wire type and every consumer together                                     |
|                   | `auth-flows`                                   | Google + email/password, tokens, cookies, SecureStore                                |
|                   | `nest-module`, `drizzle`                       | the API module shape; tables, migrations, queries                                    |
|                   | `expo-mobile`, `mobile-ui`                     | the mobile app's structure, lifecycle and UI                                         |

## 5. Vendored community skills

The most-used community skills for this stack, copied verbatim into `.claude/skills` and `.opencode/skills`, pinned by commit and hash
in `skills-lock.json`, protected from hand edits, listed in `VENDORED_SKILLS` (checker + guard).

| Skill                              | Source                                       | Commit  | Covers                                                 |
| ---------------------------------- | -------------------------------------------- | ------- | ------------------------------------------------------ |
| `vercel-react-best-practices`      | vercel-labs/agent-skills                     | 5a37a63 | React performance and correctness rules (web + mobile) |
| `vercel-composition-patterns`      | vercel-labs/agent-skills                     | 5a37a63 | component composition, compound components             |
| `web-design-guidelines`            | vercel-labs/agent-skills                     | 5a37a63 | UI review checklist (a11y, forms, motion, content)     |
| `vercel-react-native-skills`       | vercel-labs/agent-skills                     | 5a37a63 | React Native performance and patterns                  |
| `frontend-design`                  | anthropics/skills                            | 6e83444 | distinctive UI craft (the brand kit wins on look)      |
| `shadcn`                           | shadcn-ui/ui                                 | c1ead5c | shadcn components, composition, CLI, styling rules     |
| `tailwind-design-system`           | wshobson/agents                              | c96b5f6 | Tailwind v4 tokens and design systems                  |
| `typescript-advanced-types`        | wshobson/agents                              | c96b5f6 | generics, conditional and mapped types, guards         |
| `tanstack-query-best-practices`    | DeckardGer/tanstack-agent-skills             | b2fc14c | queries, keys, mutations, caching                      |
| `tanstack-router`                  | tanstack-skills/tanstack-skills              | 6f5521e | routes, loaders, search params                         |
| `tanstack-start`                   | tanstack-skills/tanstack-skills              | 6f5521e | SSR, server functions                                  |
| `tanstack-table`                   | tanstack-skills/tanstack-skills              | 6f5521e | tables                                                 |
| `tanstack-form`                    | tanstack-skills/tanstack-skills              | 6f5521e | forms                                                  |
| `zod`                              | pproenca/dot-skills                          | cf93c57 | Zod 4 schemas (api, web, mobile)                       |
| `accessibility`                    | addyosmani/web-quality-skills                | afa8da9 | WCAG audit and fixes                                   |
| `playwright-best-practices`        | currents-dev/playwright-best-practices-skill | 0b75b58 | end-to-end tests (web)                                 |
| `vitest`                           | antfu/skills                                 | 0ecc25a | Vitest (api, web)                                      |
| `pnpm`                             | antfu/skills                                 | 0ecc25a | pnpm workspaces and CLI                                |
| `turborepo`                        | vercel/turborepo                             | 4ec5c46 | Turborepo tasks and caching                            |
| `api-and-interface-design`         | addyosmani/agent-skills                      | e997ac5 | API and module boundary design                         |
| `security-and-hardening`           | addyosmani/agent-skills                      | e997ac5 | security review and hardening                          |
| `nestjs-best-practices`            | Kadajett/agent-nestjs-skills                 | 3986e0c | NestJS architecture, DI, security, performance         |
| `drizzle-orm-patterns`             | giuseppe-trisciuoglio/developer-kit          | fe73fb3 | Drizzle schemas, queries, transactions, migrations     |
| `supabase-postgres-best-practices` | supabase/agent-skills                        | c9be0e9 | PostgreSQL schema, index and query performance         |
| `react-native-best-practices`      | callstackincubator/agent-skills              | 59e9d17 | React Native performance profiling and fixes           |
| `react-native-testing`             | callstack/react-native-testing-library       | 07df7ea | React Native Testing Library                           |
| `expo-native-ui`                   | expo/skills                                  | a857fb5 | native-feeling Expo UI                                 |
| `expo-router`                      | expo/skills                                  | a857fb5 | Expo Router                                            |
| `expo-data-fetching`               | expo/skills                                  | a857fb5 | data fetching in Expo                                  |
| `expo-design-system`               | expo/skills                                  | a857fb5 | design systems in Expo                                 |
| `expo-project-structure`           | expo/skills                                  | a857fb5 | Expo project layout                                    |
| `expo-dev-client`                  | expo/skills                                  | a857fb5 | development builds                                     |
| `expo-upgrade`                     | expo/skills                                  | a857fb5 | SDK upgrades                                           |
| `eas-app-stores`                   | expo/skills                                  | a857fb5 | store submission                                       |
| `eas-workflows`                    | expo/skills                                  | a857fb5 | EAS CI/CD workflows                                    |
| `eas-update`                       | expo/skills                                  | a857fb5 | over-the-air updates                                   |

**They are upstream text: generic advice, and the guides win** where they differ. Known differences: NestJS uses Zod (not
class-validator), `jose` (not Passport), repositories (not services querying); shadcn never runs `init`, `apply` or `--preset` (the brand
theme is fixed); `frontend-design` and `tailwind-design-system` yield to [ui-brand](../frontend/ui-brand.md); Expo UI advice yields to the
tis3a tokens and RTL.

Local patches (re-apply after every update):

1. `shadcn`: load-time command and `allowed-tools` use the pinned CLI (`pnpm --filter @tis3a/web exec shadcn`), never `npx shadcn@latest`
   (`pnpm check:ai` fails if a skill downloads code when it loads).
2. `drizzle-orm-patterns`: the upstream `allowed-tools: Read, Write, Edit, Bash, …` line is removed (no blanket tool grant).
3. `react-native-best-practices`: the `references/images/` screenshots (6.5 MB) are removed and their links replaced by their captions.

Updating (owner-approved; the shell guard asks): in a scratch folder run `npx skills add <source> --skill <name> -a claude-code -y`,
review the diff (scripts, `allowed-tools`, load-time `!` commands, links to unknown hosts), re-apply the patches, copy the folder to both
`.claude/skills/` and `.opencode/skills/`, update `skills-lock.json` and the table above, run `pnpm format` and `pnpm check:ai`.

## 6. Changing the AI environment

1. Change the **guide** first (the rule's single home); if the rule is mechanical, update the **checker** too and prove it with a
   negative probe (a throwaway file that must fail), then remove the probe.
2. Update pointers only when the guide map changed (`AGENTS.md`, the `engineering-guides` skill, `guides/README.md`,
   `.claude/hooks/paths.mjs`).
3. Mirror `.claude/` to `.opencode/`; `pnpm check:ai` fails otherwise.
4. Hooks, settings, checkers, lint config, `skills-lock.json` and vendored skills are **protected**: an AI session proposes the change and
   the owner applies or approves it.

## 7. What `pnpm check:ai` verifies

Links and backticked repo paths in guides, AGENTS files, agents, commands and project skills exist; every `pnpm …` mentioned exists;
`.claude`/`.opencode` skills, commands and agents agree; front matter is valid; `CLAUDE.md` files import `AGENTS.md`; every skill, agent
and command is listed in `AGENTS.md` and vice versa; hooks referenced in settings exist; `bash-guard.mjs --test` passes; `paths.mjs` covers
every app and maps to existing guides; vendored skills are pinned, listed, protected and never download code at load; both tools see the
same MCP servers; checkers, generators, git hooks and CI workflows exist.
