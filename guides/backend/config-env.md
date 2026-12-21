# Config and env

- The environment is validated once by `AppEnvSchema` (`src/app/dtos/app.env.dto.ts`); the app refuses to start on an
  invalid value. Each concern reads it through one `registerAs` file in `src/configs` and is injected with `ConfigService`.
- `apps/api/.env.example` lists every variable with a safe development value; real `.env` files are never committed or
  read by an AI session.
- Production requires real values for every secret (`SECRETS_ENCRYPTION_KEY`, `JWT_SECRET`, Google credentials, VAPID
  keys, Expo access token, SMTP, `SHARE_URL_SECRET`) and refuses the development defaults.

| Variable                                                                                                                  | Used by            | Issue  |
| ------------------------------------------------------------------------------------------------------------------------- | ------------------ | ------ |
| `NODE_ENV`, `PORT`, `DATABASE_URL`, `DATABASE_URL_TEST`, `WEB_ORIGIN`, `TRUST_PROXY_HOPS`                                 | app                | exists |
| `SECRETS_ENCRYPTION_KEY`, `WORKERS_ENABLED`, `EMAIL_*`                                                                    | kits               | exists |
| `API_ORIGIN`, `JWT_SECRET`, `JWT_ACCESS_TTL`, `JWT_REFRESH_TTL`                                                           | token kit, auth    | A1.2   |
| `GOOGLE_WEB_CLIENT_ID`, `GOOGLE_WEB_CLIENT_SECRET`, `GOOGLE_IOS_CLIENT_ID`, `GOOGLE_ANDROID_CLIENT_ID`                    | auth               | A1.4   |
| `NOMINATIM_BASE_URL`, `NOMINATIM_USER_AGENT`                                                                              | geocoding kit      | A1.7   |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `EXPO_ACCESS_TOKEN`                                             | push kit           | A1.12  |
| `SHARE_URL_SECRET`                                                                                                        | closes             | A5.2   |
| `SENTRY_DSN` (optional; unset = Sentry off)                                                                               | api (`app.sentry`) | C0.2   |
| `POSTHOG_PERSONAL_API_KEY`, `POSTHOG_PROJECT_ID` (optional, together; unset = no PostHog delete request)                  | analytics kit      | A6.1   |
| `POSTHOG_HOST` (optional; default `https://eu.posthog.com`), web `VITE_POSTHOG_HOST` (default `https://eu.i.posthog.com`) | analytics          | C0.3   |
| `VITE_POSTHOG_KEY`, `EXPO_PUBLIC_POSTHOG_KEY`, `VITE_SENTRY_DSN`, `EXPO_PUBLIC_SENTRY_DSN` (optional)                     | web, mobile        | C0.2   |
