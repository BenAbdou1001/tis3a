# Frontend testing

| Kind                         | Tool                                 | Where                          | Runs in                                       |
| ---------------------------- | ------------------------------------ | ------------------------------ | --------------------------------------------- |
| unit (pure helpers, mappers) | Vitest                               | `apps/web/tests/**/*.test.ts`  | `pnpm --filter @tis3a/web test`, `pnpm check` |
| component / page             | Vitest + React Testing Library + MSW | `apps/web/tests/**/*.test.tsx` | same                                          |
| end-to-end                   | Playwright                           | `apps/web/e2e`                 | C6.2 workflow                                 |

Tests mirror `src`: `src/features/today/api/mappers.ts` → `tests/features/today/api/mappers.test.ts`.

## 1. What must be tested

- Every `api/mappers.ts` and `src/shared/lib/api-client.ts` (**checked**).
- Every pure helper in `lib/`: time parsing (`14:05`, `14.05`, `1405`, `9:5`, rejects `25:00`), duration formatting, allocation preview.
- Each page's four states (pending skeleton, error with retry, empty, success) and its main interactions.
- Time-dependent UI with a fixed clock: the prayer-gap state, the 15-minute prayer notice, block transitions, the timer readout.

## 2. Shapes

```tsx
it('shows the prayer state during the gap after Maghrib', async () => {
  vi.setSystemTime(new Date('2026-12-02T17:20:00Z')) // 20:20 Algiers
  server.use(
    http.get(`${apiUrl}/v1/today`, () =>
      HttpResponse.json({ data: todayFixture({ now: { kind: 'prayer', prayer: 'maghrib' } }) }),
    ),
  )
  await renderWithRouter(<TodayPage />)
  expect(await screen.findByText('المغرب · وقت الصلاة')).toBeVisible()
  expect(screen.queryByText('قبل الفجر')).toBeNull()
})
```

- Query by role and accessible name in Arabic (`getByRole('button', { name: 'ابدأ' })`); test ids only when nothing accessible exists.
- MSW handlers (`tests/mocks/handlers.ts`) return `@tis3a/contracts` shapes from typed fixtures (`tests/mocks/fixtures/*.ts`); a test that
  needs another answer uses `server.use(…)`. Unhandled requests fail the test.
- `userEvent` for interactions; never fire events on implementation details.
- One behaviour per test, named as the behaviour ("disables Save until the points total 9").

## 3. End-to-end

Playwright covers the core loop against a running API (C6.2): sign up → onboarding → timer → log work → habit → close → wrap-up.
Selectors are roles and labels; no sleeps (auto-waiting assertions).

Related: [react](react.md), [data-layer](data-layer.md). Community depth: skills `vitest`, `playwright-best-practices`.
