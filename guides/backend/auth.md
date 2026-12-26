# Auth

The API is the only token issuer (decision D-03). No auth SaaS, no Passport.

## Accounts

- A user signs in with **Google** or **email + password**. One email = one user: a Google sign-in with a verified email
  links to an existing email/password account; registering an email that has a Google-only account is refused with
  "use Google" (it can add a password through password reset).
- Passwords: 10–128 characters, hashed with `node:crypto` scrypt (`N=2^15, r=8, p=1`, 16-byte salt), compared in
  constant time. Login failures always answer "Email or password is incorrect"; a dummy hash is verified when the email
  is unknown so timing does not leak it.
- Email verification and password reset use single-use tokens (`auth_tokens`, stored sha256-hashed; reset 1 h,
  verification 24 h). "Forgot password" answers the same for unknown emails.
- **Changing the password** (`PUT /v1/me/password`) asks for the current one, ends every session and open reset link, and
  signs the calling client in again. Wrong guesses are capped per user like logins and answer 422, not 401: the session is
  fine. It is under `/me` because clients refresh an expired access token for every path but `/auth`.

## Tokens

| Token   | Form                                                            | Lifetime | Where                                                          |
| ------- | --------------------------------------------------------------- | -------- | -------------------------------------------------------------- |
| access  | JWT HS256 (`jose`), claims `sub`, `iss=tis3a-api`, `iat`, `exp` | 15 min   | web: `tis3a_at` cookie · mobile: memory + SecureStore          |
| refresh | opaque 32 bytes base64url, stored sha256                        | 30 days  | web: `tis3a_rt` cookie (path `/v1/auth`) · mobile: SecureStore |

- Every refresh **rotates**: the presented token is revoked and a new one is issued in the same family. Presenting a
  revoked token (reuse) revokes the whole family. Two concurrent refreshes with one token: exactly one wins (conditional
  update); the other is treated as reuse.
- Logout revokes the family of the presented refresh token and clears cookies.

## Web (cookies)

- Cookies: `HttpOnly`, `Secure` (except local http), `SameSite=Lax`; the access cookie on path `/`, the refresh cookie on
  `/v1/auth`. A readable `tis3a_csrf` cookie is set with them.
- **CSRF**: every cookie-authenticated `POST/PUT/PATCH/DELETE` (public routes included) must send `x-csrf-token` equal to
  the `tis3a_csrf` cookie, or it gets 403.
- Google redirect: `GET /v1/auth/google` sets a 10-minute httpOnly `tis3a_oauth` cookie (`state.verifier`) and redirects
  to Google with `state` and an S256 PKCE challenge. The callback checks state, exchanges the code with the verifier,
  verifies the ID token, signs in, sets cookies and redirects to `${WEB_ORIGIN}/today` (new users: `/onboarding`).
  Any failure redirects to `${WEB_ORIGIN}/login?error=google`.

## Mobile (bearer)

- Google: `expo-auth-session/providers/google` (PKCE) gets an ID token → `POST /v1/auth/google/token`.
- Email/password: `POST /v1/auth/login` with `client: "mobile"`; tokens come back in the body.
- Requests send `Authorization: Bearer <access>`. On 401 the client refreshes once (`client: "mobile"`, token in the
  body), retries, and signs out if that fails.

## Guards

- `AppAuthGuard` (global) is **default-deny**: only `@AppPublic({ reason })` routes skip it. It reads the bearer token,
  else the access cookie, verifies it and sets `request.user`.
- `AppPermissionGuard` (global) enforces `@AppPermission(...)` when a route declares one. tis3a has one role today, so
  routes rarely need it; data isolation is done by filtering every query on `request.user.id`.
