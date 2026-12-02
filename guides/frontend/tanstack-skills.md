# TanStack skills

Two layers of TanStack knowledge are available to an AI session, and they are used in this order:

1. **Package-shipped skills (Intent)**: TanStack packages ship agent skills that always match the **installed** version. They win on API
   details (option names, function signatures, file conventions).
   - List: `pnpm exec intent list` (run from the repository root).
   - Load the one for the task: `pnpm exec intent load <package>#<skill>`.
   - The SessionStart and PreToolUse hooks (`.intent/hooks/intent-claude-gate.mjs`) print the catalogue and nudge before edits.
2. **Vendored community skills** in `.claude/skills` (pinned in `skills-lock.json`): `tanstack-query-best-practices`, `tanstack-router`,
   `tanstack-start`, `tanstack-table`, `tanstack-form`. They carry patterns and pitfalls; on API details defer to Intent.

The project's own rules (where queries live, keys, invalidation, thin routes) are in [data-layer](data-layer.md),
[routing](routing.md) and [forms-and-tables](forms-and-tables.md), and **win** over both layers.

| Task                                                 | Load first                                                |
| ---------------------------------------------------- | --------------------------------------------------------- |
| a route, a guard, search params, a loader            | Intent `@tanstack/react-router` + skill `tanstack-router` |
| SSR, server functions, `createIsomorphicFn`          | Intent `@tanstack/react-start` + skill `tanstack-start`   |
| queries, mutations, invalidation, optimistic updates | skill `tanstack-query-best-practices`                     |
| a form                                               | skill `tanstack-form`                                     |
| a table                                              | skill `tanstack-table`                                    |

Report stale shipped skills (`pnpm exec intent stale`) to the owner instead of working around them.
