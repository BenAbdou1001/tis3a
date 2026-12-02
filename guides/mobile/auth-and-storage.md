# Mobile auth and storage

The flows are defined once in [backend auth](../backend/auth.md); this is the mobile side.

## 1. Sign-in

| Method           | How                                                                                                                                                                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Google           | `expo-auth-session/providers/google` with `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` (public by design); PKCE; the ID token goes to `POST /v1/auth/google/token` |
| Email + password | `POST /v1/auth/login` / `POST /v1/auth/register` with `client: "mobile"`                                                                                                                                                             |

Both return `{ user, tokens: { accessToken, refreshToken, expiresIn } }`.

## 2. Token storage

```ts
// src/shared/lib/secure-store.ts — the ONLY file that touches expo-secure-store (checked)
const opts = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK } as const
export const tokenStore = {
  get: async () => ({
    access: await SecureStore.getItemAsync('tis3a.at', opts),
    refresh: await SecureStore.getItemAsync('tis3a.rt', opts),
  }),
  set: (t: AuthTokens) =>
    Promise.all([
      SecureStore.setItemAsync('tis3a.at', t.accessToken, opts),
      SecureStore.setItemAsync('tis3a.rt', t.refreshToken, opts),
    ]),
  clear: () => Promise.all([SecureStore.deleteItemAsync('tis3a.at'), SecureStore.deleteItemAsync('tis3a.rt')]),
}
```

- Never AsyncStorage, never logs, never Sentry breadcrumbs for tokens (**checked**).
- Cold start: read tokens → `GET /v1/me` (refreshing once if needed) → session status.

## 3. Sign-out

`POST /v1/auth/logout { client: 'mobile', refreshToken }` → `tokenStore.clear()` → clear the query cache and the persisted cache →
unregister the Expo push token (`DELETE /v1/reminders/subscriptions`) → session store `signedOut`.

## 4. Password reset

"نسيت كلمة المرور" sends the email; the reset happens on the web page `${WEB_ORIGIN}/reset-password` from the email link.

Related: [data-layer](data-layer.md), [state-management](state-management.md).
