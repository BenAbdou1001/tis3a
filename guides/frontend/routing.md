# Routing

TanStack Router, file-based in `src/routes`; `src/routeTree.gen.ts` is generated (`pnpm --filter @tis3a/web generate-routes`, also by the
Vite plugin) and protected.

## 1. Route map

| URL                                                    | File                   | Guard                                       | Loader prefetches           | Page             |
| ------------------------------------------------------ | ---------------------- | ------------------------------------------- | --------------------------- | ---------------- |
| `/`                                                    | `index.tsx`            | signed in + onboarded → `/today`            | —                           | Landing (W0.6)   |
| `/privacy`                                             | `privacy.tsx`          | —                                           | —                           | Privacy policy   |
| `/login`                                               | `_auth/login.tsx`      | signed in → `/today`                        | —                           | sign-in          |
| `/register`                                            | `_auth/register.tsx`   | signed in → `/today`                        | —                           | sign-up          |
| `/forgot-password`, `/reset-password`, `/verify-email` | `_auth/*.tsx`          | —                                           | —                           | account recovery |
| `/onboarding`                                          | `_auth/onboarding.tsx` | signed out → `/login`; onboarded → `/today` | `me`                        | —                |
| `/today`                                               | `_app/today.tsx`       | signed in + onboarded                       | `today`                     | Today            |
| `/week?week=`                                          | `_app/week.tsx`        | same                                        | `weeks.get(week)`           | Week             |
| `/wrapup`                                              | `_app/wrapup.tsx`      | same                                        | `weeks.recap(current)`      | Wrap-up          |
| `/insights?period=month\|3m\|year\|custom&from=&to=`   | `_app/insights.tsx`    | same                                        | `insights(period)`          | Insights         |
| `/settings`                                            | `_app/settings.tsx`    | same                                        | `me`, `blocks`, `reminders` | Settings         |

`_auth` and `_app` are pathless layouts. An empty pathless layout (no child routes) collides with `/`; add a layout together with its first
page.

## 2. A route file

```tsx
// src/routes/_app/week.tsx
const weekSearch = z.object({ week: z.iso.date().optional().catch(undefined) })

export const Route = createFileRoute('/_app/week')({
  validateSearch: weekSearch,
  loaderDeps: ({ search }) => ({ week: search.week }),
  loader: ({ context: { queryClient }, deps }) =>
    loadPage(prefetchWeek(queryClient, deps.week), queryClient.ensureQueryData(notesListOptions())),
  pendingComponent: WeekSkeleton,
  component: WeekRoute,
})

function WeekRoute() {
  const { week } = Route.useSearch()
  return <WeekPage week={week ?? 'current'} />
}
```

- Route files are thin: `validateSearch` (Zod, with `.catch()` so a bad URL falls back instead of erroring), `beforeLoad` (guards),
  `loader` (`loadPage`: every query of the page), `pendingComponent` (the page's skeleton), and one page component from a feature barrel (**checked**). No markup beyond that component.
- Guards live in `beforeLoad` of the layout (`_app/route.tsx`): fetch `me` with `ensureQueryData(meQueryOptions())`, then
  `throw redirect({ to: '/login', search: { next: location.href } })` or to `/onboarding`.
- Shareable view state (week, period, range) lives in search params; change it with `navigate({ search: (s) => ({ ...s, week }) })` in the
  handler, never in an effect.
- Links are `<Link to>` with typed params; never build URLs as strings.
- Each layout has an `errorComponent` (`ErrorBoundary`) and `pendingComponent` (a skeleton of the shell); each page of `_app` its own
  skeleton, kept until the loader is done.

Related: [data-layer](data-layer.md), [state-management](state-management.md), [tanstack-skills](tanstack-skills.md).
Community depth: skills `tanstack-router`, `tanstack-start`.
