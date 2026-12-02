---
name: expo-mobile
description: The tis3a Expo app: thin Expo Router screens, groups and guards, feature barrels, SecureStore tokens, app lifecycle, push notifications, offline reading, EAS profiles. Use for any apps/mobile change.
---

# Expo app (short form)

Full rules: [architecture](../../../guides/mobile/architecture.md), [navigation](../../../guides/mobile/navigation.md), [react-native](../../../guides/mobile/react-native.md),
[offline](../../../guides/mobile/offline.md), [release](../../../guides/mobile/release.md).

- Features via `pnpm --filter @tis3a/mobile new:feature <name>`; screens in `app/` render one barrel component and never fetch.
- Groups: `(auth)` signed-out + onboarding; `(app)` guarded in `_layout.tsx` (session status, onboarding); `(tabs)`: اليوم، الأسبوع،
  رؤى (three tabs, like the web); Settings is a pushed screen from the avatar menu; sheets for log, quick add, rebalance, close.
- Tokens only in `src/shared/lib/secure-store.ts`; bearer client refreshes once; `EXPO_PUBLIC_*` holds public values only.
- Lifecycle: everything time-based recomputes on foreground (`AppState`); Query `focusManager`/`onlineManager` wired.
- Notifications: `expo-notifications`, Android channel "تذكير الصلاة", deep link `tis3a://today`, timer actions category.
- Offline: persisted cache for reading (only AsyncStorage use); habit check and timer stop retried when back online.
- Release: EAS profiles development/preview/production; store builds only from `mobile-v*` tags; production EAS commands need the owner.

Community depth: `expo-router`, `expo-project-structure`, `expo-data-fetching`, `vercel-react-native-skills`,
`react-native-best-practices`, `eas-app-stores`, `eas-workflows`, `eas-update`.
