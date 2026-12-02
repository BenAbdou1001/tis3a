# Mobile architecture

`apps/mobile` (`@tis3a/mobile`) is the tis3a app for iOS and Android: **Expo SDK 58** + **Expo Router**, TanStack Query + Form, Zustand,
**one axios client** (same as web), Zod, **NativeWind v4** + **react-native-reusables**, FlashList, react-native-svg, expo-secure-store,
expo-notifications, EAS. Arabic, RTL (forced), light and dark. It calls the same API as the web app with **bearer tokens**.
Rules marked **checked** fail `pnpm --filter @tis3a/mobile check:arch`.

## 1. Folder map

```
apps/mobile/
├── app/                          Expo Router: THIN screens (one feature component each)       (checked: no data access)
│   ├── _layout.tsx               fonts, providers (Query, SafeArea, theme), splash, toaster
│   ├── index.tsx                 redirect by session state
│   ├── +not-found.tsx
│   ├── (auth)/                   signed-out group + onboarding
│   └── (app)/                    signed-in group: guard in _layout.tsx; (tabs)/ (3 tabs), settings, wrapup, habit/[id]
├── src/
│   ├── features/<feature>/       same shape and names as the web features (feature-modules.md)
│   ├── shared/
│   │   ├── components/ui/        react-native-reusables primitives (CLI only)
│   │   ├── components/common/    Screen, Header, BrandMark, NineRing, Stepper, EmptyState, OfflineBanner, fields…
│   │   ├── hooks/                useNow, useAppState, useOnline, useDirtyGuard
│   │   ├── i18n/ar.ts            the same catalogue keys and glossary as web
│   │   ├── lib/                  api-client, env, secure-store, auth, query-client, theme, date, utils (cn)
│   │   ├── stores/               session-store, toast-store, …
│   │   ├── styles/tokens.ts      raw brand colours for SVG and navigation chrome
│   │   └── types/index.ts
│   └── integrations/tanstack-query/   provider (+ offline persister, M6.3)
├── assets/                       icon, adaptive icon, splash, brand SVGs (from docs/brand)
├── global.css · tailwind.config.js · metro.config.js · babel.config.js · app.config.ts · eas.json
├── tests/                        jest-expo + RNTL + msw, mirrors src/
└── e2e/                          Maestro flows
```

## 2. Dependency rules (checked)

| From → To                                                                                                        | Allowed?                                |
| ---------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `app/*` → `@/features/<f>` barrel                                                                                | yes; deep imports **no**                |
| `app/*` → `useQuery`, `useMutation`, `apiClient`                                                                 | **no** (screens stay thin)              |
| `features/a` → `features/b`                                                                                      | **no**                                  |
| `shared/*` → `features/*`                                                                                        | **no**                                  |
| anything → `axios` except `shared/lib/api-client.ts`; `apiClient` except `features/<f>/api/service.ts`; `fetch(` | **no**                                  |
| anything → `@react-navigation/*`                                                                                 | **no** (Expo Router wraps it)           |
| anything → `expo-secure-store` except `shared/lib/secure-store.ts`                                               | **no**                                  |
| anything → AsyncStorage except `src/integrations` (query persister)                                              | **no**; a token near AsyncStorage fails |
| `process.env.X` where X is not `EXPO_PUBLIC_*`                                                                   | **no**                                  |
| `.env.example` keys not `EXPO_PUBLIC_*`, or secret-looking (`SECRET`, `TOKEN`, `API_KEY`, `PASSWORD`)            | **no**                                  |
| colour literals in `.tsx`                                                                                        | **no** (tokens or `useBrandColors()`)   |

## 3. Fixed stack (checked)

Not allowed: a second state library (Redux, MobX, Jotai, Recoil, Valtio, SWR), a second UI kit (React Native Paper, NativeBase,
Gluestack, Tamagui, UI Kitten, RNE), styled-components / Emotion / Unistyles, another HTTP client or validator (ky, got, apisauce,
yup, valibot, joi), direct React Navigation stacks, `moment`.

Related: [feature-modules](feature-modules.md), [navigation](navigation.md), [data-layer](data-layer.md), [react-native](react-native.md),
[ui](ui.md). Community depth: skills `vercel-react-native-skills`, `react-native-best-practices`, `expo-project-structure`.
