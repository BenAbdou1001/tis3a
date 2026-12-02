# Offline

The MVP reads offline and writes online, with two exceptions that must survive a bad connection.

| Situation                   | Behaviour                                                                                                 |
| --------------------------- | --------------------------------------------------------------------------------------------------------- |
| cold start offline          | the persisted cache (≤ 7 days old) shows Today, Week, habits and the plan read-only, with `OfflineBanner` |
| a write offline             | "أنت غير متصل" toast; nothing is sent (no queue)                                                          |
| **habit check-off** offline | applied optimistically and retried when back online (paused mutation)                                     |
| **timer stop** offline      | the stop time is captured locally and sent when back online; the session keeps its real end time          |
| back online                 | paused mutations resume, then queries refetch                                                             |

## Implementation (M6.3)

- `src/integrations/tanstack-query/persister.ts`: `createAsyncStoragePersister` (the only AsyncStorage use, **checked**), `maxAge`
  7 days, `dehydrateOptions.shouldDehydrateQuery` keeps only `today`, `weeks`, `habits`, `plans`, `me` keys.
- `onlineManager.setEventListener` from network state; `OfflineBanner` reads `useOnline()`.
- Mutations that may be paused register `mutationFn` defaults with `queryClient.setMutationDefaults` so they can resume after a restart.

Related: [data-layer](data-layer.md), [state-management](state-management.md).
