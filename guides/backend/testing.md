# Backend testing

| Kind        | Where                                                    | Runs                                | Covers                                                                                                                    |
| ----------- | -------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| unit        | `apps/api/test/**`, mirroring `src/` as `<file>.spec.ts` | `pnpm --filter @tis3a/api test`     | domains (mocked repositories), utils and kits (pure rules with fixtures), HTTP services (mapping), guards, filters, pipes |
| integration | `apps/api/test-int/**` as `*.int.spec.ts`                | `pnpm --filter @tis3a/api test:int` | repositories against Postgres; multi-step HTTP flows through the booted app                                               |

Every file in `domains/`, `services/`, `utils/`, `guards/`, `pipes/`, `filters/` has a spec (**checked**); every spec has a source twin
(**checked**).

## 1. A domain unit test

```ts
describe('PlansDomain.rebalance', () => {
  const repo = { findOneByWeek: vi.fn(), insertRebalance: vi.fn(), replacePoints: vi.fn() }
  const clock = fixedClock('2026-12-02T10:00:00Z') // Wednesday
  const domain = new PlansDomain(
    repo as unknown as PlansRepository,
    new PlansUtil(),
    clock,
    usersDomainStub('Africa/Algiers'),
    txDatabase(),
  )

  beforeEach(() => vi.resetAllMocks())

  it('refuses a set that does not total 9', async () => {
    repo.findOneByWeek.mockResolvedValue(planFixture({ weekStart: '2026-11-30', points: { a: 4, b: 5 } }))
    await expect(domain.rebalance('u1', '2026-11-30', { a: 4, b: 4 })).rejects.toThrow(PlansPointsNotNineException)
    expect(repo.replacePoints).not.toHaveBeenCalled()
  })
})
```

## 2. Pure rules get fixture tables

```ts
it.each([
  // window minutes, expected before-block minutes (0 = no before block)
  [457, 60],
  [97, 39],
  [74, 30],
  [72, 0],
  [45, 0],
])('a %i-minute window gives a %i-minute before block', (window, expected) => {
  expect(beforeBlockMinutes(window)).toBe(expected)
})
```

Required fixture sets: block windows (Algiers, London, Oslo; summer, winter), allocation, `pointsOnDay` with several rebalances,
forgiving streaks (one miss, two misses in a week, misses across weeks, week start Monday vs Saturday), week alignment across a year
boundary, DST transitions (Europe/London), insight thresholds at and just below each boundary, refresh-token rotation and reuse.

## 3. Integration tests

- Repositories run inside `withIsolatedDatabase` (rolled back after the test).
- HTTP flows boot `AppModule` against the `*_test` database with unique emails (the schema is reset once per run by `global-setup`).
- Every endpoint has an isolation test: a second user gets 404 on the first user's ids, and their lists never contain the first user's rows.
- External services are stubbed at the kit boundary (Google JWKS, Nominatim, web push, Expo push); no test calls the internet.

## 4. Time

Rules never read `Date.now()`; they take `ClockService` (A0.2). Tests pin "now" with a fixed clock; `vi.useFakeTimers()` only for the
worker kit.

Related: [repository-pattern](repository-pattern.md), [architecture](architecture.md). Community depth: skill `vitest`.
