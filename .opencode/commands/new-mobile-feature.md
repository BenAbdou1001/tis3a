---
description: Create a mobile feature with the generator
---

1. `pnpm --filter @tis3a/mobile new:feature $ARGUMENTS`.
2. Add thin screens in `apps/mobile/app/(app)/<feature>/` (`index.tsx` list, `[id].tsx` detail) importing the barrel only.
3. `pnpm --filter @tis3a/mobile check:arch` and `pnpm --filter @tis3a/mobile test`.
