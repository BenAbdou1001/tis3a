# Feature modules

A feature is one product capability (Today, plans, habits…) with everything it needs in one folder. Create it with
`pnpm --filter @tis3a/web new:feature <name>`; never by hand (the checker requires the generated files).

## 1. Shape

```
src/features/<feature>/
├── api/
│   ├── keys.ts          query keys (hierarchical)
│   ├── service.ts       the ONLY caller of apiClient; returns @tis3a/contracts types          (checked)
│   ├── mappers.ts       contract → UI type: real minutes, translated labels, derived flags      (tested, checked)
│   ├── queries.ts       queryOptions factories + useX hooks
│   └── mutations.ts     useMutation hooks with invalidation (data-layer.md)
├── components/          the feature's UI, PascalCase .tsx                                     (checked)
│   └── index.ts         what the barrel re-exports
├── hooks/               optional: use-*.ts used only by this feature                          (checked naming)
├── stores/              optional: *-store.ts, feature-local Zustand                             (checked naming)
├── lib/                 optional: pure helpers (time parsing, allocation preview), tested
├── types/index.ts       UI types
└── index.ts             PUBLIC BARREL: page components, query options, hooks, types
```

## 2. Barrel rules

- Routes and other code import a feature only through `@/features/<feature>` (**checked**).
- The barrel never exports `service` or `mappers` (wire types stay inside the feature).
- Export what a route needs: the page component, the `queryOptions` its loader prefetches, and types used in route search params.

```ts
// features/today/index.ts
export { TodayPage } from './components'
export { todayQueryOptions } from './api/queries'
export type { TodayView } from './types'
```

## 3. Isolation

- A feature never imports another feature (**checked**). When Today needs the habit check toggle, the toggle moves to
  `src/shared/components/common` (or Today renders a slot the route fills from the habits barrel).
- Cross-feature UI state (toast queue, quick-add open, finish-prompt queue, first week) lives in `src/shared/stores`.
- The first week: onboarding, the planning page and Today share `first-week-store` (kept in the browser, per user). `GuideBar`
  says the next step and `GuideDot` waits beside its control, found by `data-guide="<name>"`. Moving or removing such a control
  means moving the attribute with it; the dot stays hidden while there is none. The morning also reads `data-day`, `data-now`,
  `data-block`, `data-prayer` and `data-area` on Today; the first visit to Week reads `data-tab`, `data-ring`, `data-planned`
  and `data-points`. "Show the guide again" (account menu) is `replay` of the store; a guide put off for the tab uses
  `guideLaterFlag`, so that a replay clears it.
- Copy belongs to the feature's section of `src/shared/i18n/ar.ts` (`today.*`, `habits.*`).

## 4. Tests

Each feature has `tests/features/<feature>/api/mappers.test.ts` (created by the generator, **checked**) plus component tests for its
states and interactions ([testing](testing.md)).

Related: [architecture](architecture.md), [data-layer](data-layer.md), [routing](routing.md).
