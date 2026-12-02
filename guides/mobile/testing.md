# Mobile testing

| Kind                            | Tool                                           | Where                             | Runs in                                          |
| ------------------------------- | ---------------------------------------------- | --------------------------------- | ------------------------------------------------ |
| unit (helpers, mappers, stores) | jest-expo                                      | `apps/mobile/tests/**/*.test.ts`  | `pnpm --filter @tis3a/mobile test`, `pnpm check` |
| component / screen              | jest-expo + React Native Testing Library + msw | `apps/mobile/tests/**/*.test.tsx` | same                                             |
| end-to-end                      | Maestro                                        | `apps/mobile/e2e/*.yaml`          | before each release (C6.2)                       |

## Rules

- Required: every `api/mappers.ts`, `src/shared/lib/api-client.ts`, `secure-store.ts`, session logic, pure helpers (time parsing
  shares the web test table), and each screen's pending/error/empty/success states.
- Query by accessible label and role in Arabic (`screen.getByRole('button', { name: 'ابدأ' })`); `await render(...)` (RNTL 14 is async).
- HTTP mocked with msw (`tests/mocks/handlers.ts`, `setupServer` from `msw/native`), fixtures typed by `@tis3a/contracts`.
- Time-dependent behaviour with fake timers and a fixed "now"; app lifecycle with a mocked `AppState`.
- Native modules (SecureStore, Notifications, Location) are mocked at the module boundary, never inside features.

```tsx
it('recomputes the block when the app returns to the foreground', async () => {
  jest.setSystemTime(new Date('2026-12-02T12:00:00Z'))
  await render(<TodayScreen />)
  jest.setSystemTime(new Date('2026-12-02T15:10:00Z'))
  act(() => mockAppState.emit('change', 'active'))
  expect(await screen.findByText('بعد العصر')).toBeOnTheScreen()
})
```

Related: [react-native](react-native.md). Community depth: skills `react-native-testing`.
