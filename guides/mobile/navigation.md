# Navigation

Expo Router, file-based in `apps/mobile/app`. React Navigation is never imported directly (**checked**). The places are the web
ones ([ui-brand](../frontend/ui-brand.md), UI directive): **three tabs** (Today, Week, Insights); Settings and Sign out live in the
avatar menu of the shared header.

## 1. Route map

| Route                                                                | File                         | Kind                                                 | Issue                  |
| -------------------------------------------------------------------- | ---------------------------- | ---------------------------------------------------- | ---------------------- |
| `/`                                                                  | `app/index.tsx`              | redirect by session: login, onboarding or tabs       | M1.3                   |
| `/(auth)/login`                                                      | `app/(auth)/login.tsx`       | stack                                                | M1.1                   |
| `/(auth)/register`, `/(auth)/forgot-password`                        | `app/(auth)/*.tsx`           | stack                                                | M1.2                   |
| `/(auth)/onboarding`                                                 | `app/(auth)/onboarding.tsx`  | stack, steps 2–3                                     | M1.4, M2.4             |
| `/(app)/(tabs)`                                                      | `app/(app)/(tabs)/index.tsx` | tab اليوم                                            | M2.5                   |
| `/(app)/(tabs)/week`                                                 | `…/week.tsx`                 | tab الأسبوع                                          | M3.1                   |
| `/(app)/(tabs)/insights`                                             | `…/insights.tsx`             | tab رؤى                                              | M5.3                   |
| `/(app)/settings`                                                    | `app/(app)/settings.tsx`     | stack screen pushed from the avatar menu (not a tab) | M1.5                   |
| `/(app)/wrapup`                                                      | `app/(app)/wrapup.tsx`       | full-screen stack                                    | M3.4                   |
| `/(app)/habit/[id]`                                                  | `app/(app)/habit/[id].tsx`   | modal                                                | M4.2                   |
| `/(app)/log`, `/(app)/quick-add`, `/(app)/rebalance`, `/(app)/close` | `app/(app)/*.tsx`            | form sheets                                          | M2.8, M2.2, M3.3, M5.1 |

## 2. Guards

```tsx
// app/(app)/_layout.tsx
export default function AppLayout() {
  const { status, user } = useSessionStore()
  if (status === 'loading') return null // splash stays visible
  if (status === 'signedOut') return <Redirect href="/(auth)/login" />
  if (!user?.onboarded) return <Redirect href="/(auth)/onboarding" />
  return <Stack screenOptions={{ headerShown: false }} />
}
```

## 3. Rules

- Screens are thin: read params, render one feature component (**checked**).
- Typed routes (`experiments.typedRoutes`); never build paths as strings.
- Deep links: scheme `tis3a://`; a prayer notification opens `tis3a://today`; the timer action opens nothing (handled in the background).
- Back behaviour: sheets close with swipe-down / hardware back through the dirty guard; tabs never stack history.
- RTL: tab order and stack transitions follow `I18nManager` (forced RTL); never hard-code slide directions.

Related: [architecture](architecture.md), [state-management](state-management.md). Community depth: skill `expo-router`.
