# Security

- **Isolation (NFR-09)**: every repository method on user data takes `userId`; an object that belongs to another user is
  answered as "not found". Each endpoint has a test proving a second user cannot read or change it.
- **Default deny**: every route needs a signed-in user unless it is `@AppPublic({ reason })`.
- **Tokens and cookies**: [auth](auth.md). Secrets compared in constant time. Token values are never logged.
- **CSRF**: double-submit header on cookie-authenticated mutations; `SameSite=Lax` cookies; CORS allows only `WEB_ORIGIN`
  with credentials.
- **Rate limits (NFR-10)**: [http-routing](http-routing.md).
- **Signed share links (NFR-11)**: HMAC-SHA256 over `imageId.expiresAt` with `SHARE_URL_SECRET`, 15-minute expiry.
- **Profile pictures**: only bytes that start as a JPEG, under the size limit, are stored; they are served as `image/jpeg` with
  `nosniff` from an unguessable key. The web app redraws the picture first, which drops its metadata (place, device). Export
  includes it, account deletion removes it.
- **Privacy (NFR-12)**: personal data is limited to email, name, avatar URL, location (5 dp), city, timezone. Export and
  delete are self-serve. Logs and Sentry events never contain emails, tokens, notes, task titles or coordinates.
- **Input**: all input through Zod; no raw SQL string building (Drizzle parameters only).
- **Env files**: an AI session never opens one. It uses `scripts/env-manager.sh`: `set KEY VALUE`, `remove KEY`,
  `exists KEY`, `list-keys`, each with an optional final `--app api|web|mobile` (default `api`). It prints names, never
  values. There is no backup, so `set` on an existing key and `remove` need the owner's request.
- **Dependencies**: no new package without the owner; Dependabot/`pnpm audit` findings are fixed before release.
