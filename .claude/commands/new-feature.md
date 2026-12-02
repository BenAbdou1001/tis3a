---
description: Create a web feature with the generator
---

1. `pnpm --filter @tis3a/web new:feature $ARGUMENTS`.
2. Add thin routes under `apps/web/src/routes/dashboard/` that import the feature barrel only.
3. `pnpm --filter @tis3a/web check:arch` and `pnpm --filter @tis3a/web test`.
