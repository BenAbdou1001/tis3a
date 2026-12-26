# State management

Every piece of state has exactly one owner. Pick it with this table; the first row that matches wins.

| The state is…                               | Owner                            | tis3a examples                                                                |
| ------------------------------------------- | -------------------------------- | ----------------------------------------------------------------------------- |
| data the server owns                        | TanStack Query                   | Today, plan, sessions, **the running timer**, habits, streaks, insights, `me` |
| shareable or bookmarkable view state        | URL search params                | `?week=`, `?period=`, `?from=&to=`                                            |
| a form being edited                         | TanStack Form                    | plan form, log form, area/habit/task editors                                  |
| UI state shared by several features         | Zustand in `src/shared/stores`   | toast queue, quick-add open, finish-prompt queue, banner dismissals           |
| UI state of one feature spanning components | Zustand in `features/<f>/stores` | wrap-up step choices, time-log selected day                                   |
| everything else                             | component `useState`             | an open popover, a hovered cell                                               |

## Rules

- **Never copy server data into a store or `useState`.** Derive from the query (`select`) instead.
- **The timer is server state.** `GET /v1/sessions/timer` holds `startedAt`, `pausedSeconds`, `targetMinutes`; the display is computed
  from them and a shared ticking clock (`useNow`). A reload or a second tab shows the same timer.
- **"Now" comes from the server once.** `today.serverNow` gives the clock offset; components use `useNow(dataUpdatedAt)` corrected by that offset, so
  a wrong device clock cannot put the user in the wrong block.
- Zustand stores are small, typed and read with selectors (`useToastStore((s) => s.current)`), one store per concern, file `*-store.ts`.
- Browser storage only through `src/shared/lib/storage.ts` (theme, dismissed hints). Never tokens, never server data (**checked**).

```ts
// src/shared/stores/finish-prompt-store.ts
interface FinishPromptState {
  pending: { sessionId: string; taskId: string; taskTitle: string } | null
  ask: (p: NonNullable<FinishPromptState['pending']>) => void
  answer: () => void
}
export const useFinishPromptStore = create<FinishPromptState>((set) => ({
  pending: null,
  ask: (pending) => set({ pending }),
  answer: () => set({ pending: null }),
}))
```

Related: [data-layer](data-layer.md), [forms-and-tables](forms-and-tables.md), [routing](routing.md), [react](react.md).
