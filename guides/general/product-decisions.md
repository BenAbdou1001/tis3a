# Product decisions

The source of truth for scope is the tis3a PRD (v1.0, 14 epics, FR-01…FR-57, NFR-01…NFR-24). This guide records how the
build differs from it and which third parties the product uses. A change here needs the owner.

## Decisions that differ from the PRD

| ID   | Decision                                                                                                               | PRD said               | Why                                                                                                             |
| ---- | ---------------------------------------------------------------------------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------- |
| D-01 | **Web + mobile in the MVP** (TanStack Start web, Expo app)                                                             | Web only, mobile later | Owner request; one API serves both.                                                                             |
| D-02 | **Google + email/password** sign-in                                                                                    | Google only            | Owner request. Same email = one account.                                                                        |
| D-03 | **API-issued tokens**: 15-min JWT access + 30-day rotating refresh (web: httpOnly cookies + CSRF; mobile: SecureStore) | Server-side sessions   | One mechanism for web and mobile. See [auth](../backend/auth.md).                                               |
| D-04 | **Prayer times computed locally** with the `adhan` library                                                             | Aladhan API + cache    | No network dependency (NFR-06 by design), built-in high-latitude rules, deterministic tests.                    |
| D-05 | **No Redis / BullMQ at MVP.** Jobs run in the API's worker kit on Postgres tables (reminder deliveries, share renders) | Redis + BullMQ         | One stateful dependency (Postgres). Upgrade when one API instance is no longer enough (NFR-22).                 |
| D-06 | **Arabic first, RTL** (strings externalised; English/French later)                                                     | English at launch      | The brand (تسعة) is Arabic.                                                                                     |
| D-07 | **shadcn/ui** (web) and **react-native-reusables + NativeWind** (mobile)                                               | —                      | Owner choice.                                                                                                   |
| D-08 | Before-block length = `min(60, 40 % of the window)`, dropped under 30 min                                              | Not specified          | Matches the prototype's blocks.                                                                                 |
| D-09 | Share images are rendered by the API and stored in Postgres (`share_images`, purged after 24 h)                        | Object storage         | No storage service needed for 15-minute links.                                                                  |
| D-10 | Daily Close locks at the next day's Isha                                                                               | Open question          | A user who does not open the app at night closes the day the morning after.                                     |
| D-11 | Manual logging reaches 7 days back but never before the current week's start                                           | Open question          | A week's record closes with its wrap-up.                                                                        |
| D-12 | Prayer gap fixed at 30 min for every prayer, including Jumu'ah                                                         | Open question          | Simplest; revisit after launch.                                                                                 |
| D-13 | Weekly target is a setting (default 19 h), not asked in onboarding                                                     | Open question          | Keeps onboarding to 3 steps.                                                                                    |
| D-14 | **TanStack Form** for every form (web + mobile) with Zod schemas                                                       | —                      | One headless form library across both apps; fits the TanStack stack.                                            |
| D-15 | **36 community skills vendored** (pinned in `skills-lock.json`) next to the project skills                             | —                      | Best-known upstream knowledge per technology; the guides win where they differ ([ai-workflow](ai-workflow.md)). |
| D-16 | Profile pictures are cropped to 256 px in the browser and stored in Postgres (`user_avatars`)                          | Object storage         | One small file per user; no storage service, as for D-09.                                                       |

## Third parties

| Need                                               | Choice                                                                                | Where            | Fallback / notes                                              |
| -------------------------------------------------- | ------------------------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------- |
| Google sign-in                                     | Google OAuth 2.0 (web: code + PKCE; mobile: `expo-auth-session` ID token)             | api, web, mobile | Email/password stays available.                               |
| Token signing, ID-token verification               | `jose`                                                                                | api              | Google JWKS cached by `jose`.                                 |
| Password hashing                                   | `node:crypto` scrypt                                                                  | api              | No bcrypt/argon2 package.                                     |
| Prayer times                                       | `adhan` (MIT, local calculation)                                                      | api              | None needed (offline).                                        |
| City search / reverse geocoding                    | OpenStreetMap **Nominatim** (1 request/s, identifying User-Agent, cached in Postgres) | api              | Cache first; a paid geocoder only if the usage policy is hit. |
| Timezone from coordinates                          | `@photostructure/tz-lookup`                                                           | api              | Client timezone (`Intl`, `expo-localization`) as a hint.      |
| Transactional email (password reset, verification) | SMTP through the existing email kit (provider: Resend SMTP)                           | api              | `EMAIL_PROVIDER=log` in development.                          |
| Web push                                           | Web Push with VAPID keys (`web-push`) + a service worker                              | api, web         | In-app banner. Expired subscriptions are deleted.             |
| Mobile push                                        | Expo Push Service (`expo-server-sdk`) + `expo-notifications`                          | api, mobile      | In-app banner. Invalid tokens are deleted.                    |
| Share images                                       | `satori` + `@resvg/resvg-js`, fonts Alexandria + Geist Mono                           | api              | `status = failed`, retry 3×.                                  |
| Location on device                                 | Browser Geolocation API; `expo-location`                                              | web, mobile      | City search.                                                  |
| Errors                                             | Sentry (`@sentry/nestjs`, `@sentry/react`, `@sentry/react-native`)                    | all              | PII scrubbed (NFR-12).                                        |
| Product analytics                                  | PostHog (`posthog-js`, `posthog-react-native`)                                        | web, mobile      | Only the funnel events in [quality-gates](quality-gates.md).  |
| Mobile build and stores                            | EAS Build + EAS Submit                                                                | mobile           | Tag `mobile-v*` only.                                         |
| Database                                           | PostgreSQL 17                                                                         | api              | Daily snapshots + point-in-time recovery (NFR-07).            |

Not used, on purpose: Redis, BullMQ, Aladhan API, any chart library (bars are plain SVG/CSS), any i18n library
(typed dictionaries + `Intl`), Passport, bcrypt, a second HTTP client or state library.

## Open questions (owner)

1. Which languages follow Arabic: English, French, or both?
2. Should the weekly target be asked during onboarding later (D-13)?
3. Jumu'ah: longer prayer gap on Fridays (D-12)?
