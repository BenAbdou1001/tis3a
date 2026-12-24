---
name: tanstack-query
description: The tis3a data layer for web and mobile: the five api files, one api client, keys, loaders, invalidation table, optimistic updates. Use when adding or changing server data in a feature.
---

# Data layer (short form)

Full rules: [frontend data-layer](../../../guides/frontend/data-layer.md), [mobile data-layer](../../../guides/mobile/data-layer.md).

- Each feature has `api/keys.ts`, `service.ts` (the only `apiClient` caller), `mappers.ts` (contract → UI, tested), `queries.ts`
  (`xQueryOptions` + `useX`), `mutations.ts` (`useVerbNoun` with invalidation).
- Web routes prefetch in the loader with `ensureQueryData`; components read with `useQuery`. Mobile screens read in the feature component.
- Web client: cookies + `x-csrf-token`; mobile client: bearer from SecureStore. Both refresh once on 401 and expose `ApiError` with
  `module` + `statusCodeKey`.
- Invalidate what changed (timer → `sessions.timer`, `today`, `weeks`; plan → `plans`, `today`, `weeks`; habit → `habits`, `today`; …).
- Optimistic only for instant controls (habit check, task done, timer pause/resume, dividing a block) with snapshot + rollback.
- `today` refetches on focus/foreground and every 60 s; the timer display ticks locally.

```ts
export const todayQueryOptions = () =>
  queryOptions({ queryKey: ['today'], queryFn: todayService.get, select: toTodayView, refetchInterval: 60_000 })
```

Community depth: `tanstack-query-best-practices`; API details from Intent (skill `tanstack-intent`).
