# Data layer

Server data is fetched and cached by **TanStack Query** through **one axios client**. Each feature owns five files under `api/`, created by
the generator. Wire types come from `@tis3a/contracts` ([contracts](../contracts.md)).

## 1. The API client

`src/shared/lib/api-client.ts` is the only axios instance (**checked**). It:

- uses `VITE_API_URL` as base URL and `withCredentials: true` (tokens are httpOnly cookies, [auth](../backend/auth.md));
- forwards the incoming `cookie` header during SSR;
- sends `x-csrf-token` (read from the `tis3a_csrf` cookie) on POST/PUT/PATCH/DELETE;
- on a 401 from any route except `/v1/auth/*`, calls `POST /v1/auth/refresh { client: 'web' }` **once** (concurrent 401s share the same
  promise), retries the request, and otherwise sends the user to `/login?expired=1`;
- cannot refresh during SSR: the refresh cookie goes to the API only. A guarded route therefore sets `ssr: () => ssrWhenSessionKnown()`:
  when the access cookie has run out and the session has not, the server sends the skeleton and the browser renews first;
- turns every failure into `ApiError { status, module, statusCodeKey, message, metadata }`.

## 2. The five files

```ts
// features/plans/api/keys.ts
export const plansKeys = {
  all: ['plans'] as const,
  week: (weekStart: LocalDate) => [...plansKeys.all, 'week', weekStart] as const,
  schedule: (weekStart: LocalDate) => [...plansKeys.all, 'schedule', weekStart] as const,
}

// features/plans/api/service.ts — the ONLY caller of apiClient (checked)
export const plansService = {
  get: (weekStart: LocalDate) =>
    apiClient.get<ApiResponse<PlanDto | null>>(`/v1/plans/get/${weekStart}`).then((r) => r.data.data),
  create: (body: CreatePlanRequest) =>
    apiClient.post<ApiResponse<PlanDto>>('/v1/plans/create', body).then((r) => r.data.data),
  rebalance: (weekStart: LocalDate, body: RebalanceRequest) =>
    apiClient.post<ApiResponse<PlanDto>>(`/v1/plans/rebalance/${weekStart}`, body).then((r) => r.data.data),
}

// features/plans/api/mappers.ts — contract → UI type (tested)
export const toPlan = (dto: PlanDto): Plan => ({
  weekStart: dto.weekStart,
  goal: dto.goalText,
  points: Object.fromEntries(dto.points.map((p) => [p.areaId, p.points])),
  plannedMinutes: Object.fromEntries(dto.plannedMinutes.map((p) => [p.areaId, p.minutes])),
  mode: dto.scheduleMode,
})

// features/plans/api/queries.ts
export const planQueryOptions = (weekStart: LocalDate) =>
  queryOptions({
    queryKey: plansKeys.week(weekStart),
    queryFn: () => plansService.get(weekStart),
    select: (dto) => (dto ? toPlan(dto) : null),
  })
export const usePlan = (weekStart: LocalDate) => useQuery(planQueryOptions(weekStart))

// features/plans/api/mutations.ts
export function useRebalance(weekStart: LocalDate) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: RebalanceRequest) => plansService.rebalance(weekStart, body),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: plansKeys.all }),
        qc.invalidateQueries({ queryKey: ['today'] }),
        qc.invalidateQueries({ queryKey: ['weeks'] }),
      ]),
  })
}
```

## 3. Rules

- **Loaders prefetch, components read.** A route loader calls `queryClient.ensureQueryData(xQueryOptions(…))`; the page component calls
  the matching `useQuery`. No fetching in effects. The loader waits for every query the page shows, cards from other
  features included: `loadPage(prefetchX(queryClient), queryClient.ensureQueryData(yOptions()), …)`. The page appears once, whole; a
  failed query shows its own error there. Data of a dialog or a closed tab loads when it opens.
- **Keys are hierarchical** and come from `keys.ts`; never inline arrays in components.
- **Invalidate what changed**, using this table:

| Mutation                                            | Invalidates                                               |
| --------------------------------------------------- | --------------------------------------------------------- |
| timer start/pause/resume/stop                       | `['sessions','timer']`, `['today']`, `['weeks']`          |
| session create/delete/restore                       | `['sessions']`, `['today']`, `['weeks']`, `['tasks']`     |
| task create/update/delete                           | `['tasks']`, `['today']`, `['weeks']`                     |
| timer task                                          | `['sessions','timer']`, `['today']`                       |
| divide a block of today or this week                | `['today']`, `['weeks']`                                  |
| note create/tick/undo/delete                        | `['notes']`                                               |
| note turned into a task                             | `['notes']`, `['tasks']`, `['today']`, `['weeks']`        |
| plan create/rebalance, review complete              | `['plans']`, `['today']`, `['weeks']`                     |
| area save                                           | `['areas']`, `['tasks']`, `['plans']`, `['weeks']`        |
| profile picture                                     | `['me']`                                                  |
| habit check/undo/save/delete                        | `['habits']`, `['today']`                                 |
| settings (location, method, mosque minutes, blocks) | `['me']`, `['days']`, `['today']`, `['plans','schedule']` |
| settings (week start, days off)                     | the same, and `['weeks']`, `['plans']`, `['habits']`      |

- **Optimistic updates** only for instant controls (habit check, task done, timer pause/resume, dividing a block), with an `onMutate` snapshot and an
  `onError` rollback.
- **Freshness**: default `staleTime` 30 s; `me` 5 min; `today` refetches on window focus and every 60 s; the timer display ticks locally
  from `startedAt` (never refetch every second).
- **Errors** reach the UI as `ApiError`; the component shows the catalogue message for `errors.<module>.<statusCodeKey>` with a retry.

Related: [architecture](architecture.md), [state-management](state-management.md), [feature-modules](feature-modules.md), [testing](testing.md).
Community depth: skills `tanstack-query-best-practices`, `tanstack-start`, `tanstack-router`.
