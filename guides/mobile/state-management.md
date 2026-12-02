# Mobile state management

| The state is…                   | Owner                                                                      | Examples                                       |
| ------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------- |
| data the server owns            | TanStack Query (persisted for offline reading, M6.3)                       | Today, plan, **timer**, habits                 |
| the session                     | SecureStore (tokens) + `src/shared/stores/session-store.ts` (status, user) | signed in/out, `me`                            |
| navigation params               | Expo Router (`useLocalSearchParams`)                                       | habit id, week                                 |
| a form being edited             | TanStack Form                                                              | plan form, log sheet                           |
| UI state shared across features | Zustand in `src/shared/stores`                                             | toast queue, quick-add open, banner dismissals |
| UI state of one feature         | Zustand in `features/<f>/stores`                                           | wrap-up choices, selected log day              |
| everything else                 | component state                                                            | an open sheet section                          |

- Never copy server data into stores; never store tokens outside SecureStore (**checked**).
- The timer and "now" follow the web rules ([frontend state-management](../frontend/state-management.md)), recomputed on foreground.

```ts
// src/shared/stores/session-store.ts
type SessionStatus = 'loading' | 'signedOut' | 'signedIn'
interface SessionState {
  status: SessionStatus
  user: Me | null
  accessToken: string | null
  setSession: (user: Me, accessToken: string) => void
  clear: () => void
}
```

Related: [data-layer](data-layer.md), [auth-and-storage](auth-and-storage.md).
