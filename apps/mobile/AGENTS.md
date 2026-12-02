# apps/mobile (`@tis3a/mobile`)

Expo + Expo Router, TanStack Query, Zustand, one axios client, Zod, NativeWind + react-native-reusables, FlashList, EAS.
Arabic, RTL; brand tokens from `docs/brand` (`global.css`, `src/shared/styles/tokens.ts`).

## Shape

`app` (Expo Router, thin screens) · `src/features/<feature>` (self-contained, created by the generator, public barrel) ·
`src/shared` (cross-feature kit, never imports features) · `src/integrations/tanstack-query` · `tests` (jest-expo + RNTL + msw) · `e2e` (Maestro).

## Must follow

- [architecture](../../guides/mobile/architecture.md) · [feature-modules](../../guides/mobile/feature-modules.md) · [navigation](../../guides/mobile/navigation.md)
- [data-layer](../../guides/mobile/data-layer.md) · [state-management](../../guides/mobile/state-management.md) · [offline](../../guides/mobile/offline.md)
- [ui](../../guides/mobile/ui.md) · [auth-and-storage](../../guides/mobile/auth-and-storage.md)
- [testing](../../guides/mobile/testing.md) · [release](../../guides/mobile/release.md)

## Commands

`pnpm --filter @tis3a/mobile dev` · `pnpm --filter @tis3a/mobile new:feature <name>` · `pnpm --filter @tis3a/mobile check:arch` ·
`pnpm --filter @tis3a/mobile test`. Store builds run only in `.github/workflows/mobile-release.yml` (tags `mobile-v*`).
