---
name: tanstack-intent
description: Load the package-shipped TanStack skills that match the installed versions before writing Router, Start, Query, Form or Table code. Use for any TanStack-specific change.
---

# TanStack skills (always current)

Full workflow: [tanstack-skills](../../../guides/frontend/tanstack-skills.md).

1. From the **repository root**: `pnpm exec intent list`.
2. Load the one matching your task: `pnpm exec intent load <package>#<skill>`.
3. Follow it on API details (it matches the installed version); the vendored `tanstack-*` skills add patterns; the guides win on
   project rules (thin routes, keys, invalidation).
4. Report drift (`pnpm exec intent stale`) to the owner.
