---
name: auth-flows
description: tis3a authentication end to end: Google (web redirect with PKCE, mobile ID token) and email/password, JWT access + rotating refresh tokens, web cookies with CSRF, mobile SecureStore, sign-out. Use when working on sign-in, tokens, refresh, guards or sign-out.
---

# Auth flows (short form)

Full rules: [backend auth](../../../guides/backend/auth.md), [mobile auth-and-storage](../../../guides/mobile/auth-and-storage.md), [security](../../../guides/backend/security.md).

- The API is the only issuer: access = JWT HS256 (`jose`), 15 min; refresh = opaque 32 bytes, stored sha256, 30 days, **rotated on every
  use**; reuse (or a lost race) revokes the whole family.
- Passwords: 10–128 chars, `node:crypto` scrypt, constant-time compare, generic "Email or password is incorrect", dummy-hash verify for
  unknown emails, 10 failures per email per 15 min.
- One email = one user: verified Google email links to an existing password account.
- Web: `tis3a_at` (path `/`), `tis3a_rt` (path `/v1/auth`), readable `tis3a_csrf`; httpOnly, Secure, SameSite=Lax; every cookie-auth
  mutation sends `x-csrf-token`. Google: `/v1/auth/google` (state + PKCE cookie) → callback → cookies → `/today` or `/onboarding`.
- Mobile: `expo-auth-session` Google ID token → `/v1/auth/google/token`; or `/v1/auth/login` with `client: 'mobile'`; tokens only in
  `src/shared/lib/secure-store.ts`; bearer header; refresh once on 401, then sign out.
- Guards: `AppAuthGuard` default-deny (`@AppPublic({ reason })` to open a route); every query filtered by `request.user.id`.
- Sign-out: revoke the family, clear cookies / SecureStore, query cache, push subscription.

Community depth: `security-and-hardening`.
