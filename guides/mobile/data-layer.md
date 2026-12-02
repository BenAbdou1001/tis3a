# Mobile data layer

`screen → feature barrel → queries/mutations → service → apiClient → API /v1`. Keys, services, mappers, queries, mutations and the
invalidation table are the web ones ([frontend data-layer](../frontend/data-layer.md)); this guide covers what differs.

## 1. The API client (`src/shared/lib/api-client.ts`)

- Base URL `EXPO_PUBLIC_API_URL` (validated in `src/shared/lib/env.ts`); 15 s timeout.
- `Authorization: Bearer <access>` from the session store (no cookies, no CSRF).
- On 401 (except `/v1/auth/*`): one shared refresh `POST /v1/auth/refresh { client: 'mobile', refreshToken }` with the token from
  SecureStore, store the new pair, retry once; otherwise sign out to `(auth)/login`.
- Errors become `ApiError { status, module, statusCodeKey, message, metadata }`.

```ts
let refreshing: Promise<string | null> | null = null
apiClient.interceptors.response.use(undefined, async (error: unknown) => {
  if (!isUnauthorized(error) || isAuthRoute(error) || error.config._retried) return Promise.reject(toApiError(error))
  refreshing ??= refreshTokens().finally(() => {
    refreshing = null
  }) // one refresh for concurrent 401s
  const access = await refreshing
  if (!access) {
    await signOut()
    return Promise.reject(toApiError(error))
  }
  return apiClient({
    ...error.config,
    _retried: true,
    headers: { ...error.config.headers, Authorization: `Bearer ${access}` },
  })
})
```

## 2. Query client (`src/shared/lib/query-client.ts`)

- `focusManager` follows `AppState` (refetch on foreground); `onlineManager` follows network state (pause offline).
- Defaults: `staleTime` 30 s, `retry` 2 (0 for 4xx).
- Today refetches on foreground and every 60 s while active; the timer readout ticks locally from `startedAt`.

Related: [auth-and-storage](auth-and-storage.md), [offline](offline.md), [state-management](state-management.md).
Community depth: skills `expo-data-fetching`, `tanstack-query-best-practices`.
