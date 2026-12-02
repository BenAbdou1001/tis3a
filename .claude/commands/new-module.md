---
description: Create an API module with the generator
---

1. `pnpm --filter @tis3a/api new:module $ARGUMENTS` (add `--scope public` for unauthenticated routes).
2. The generator registers the controller in `apps/api/src/router/http/router.http.<scope>.module.ts`; check it landed in the right scope.
3. `pnpm --filter @tis3a/api check:arch` and `pnpm --filter @tis3a/api test`.
