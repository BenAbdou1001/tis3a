# Issues

The tis3a build, cut from the PRD into issues that each do one job. IDs: `A` api · `W` web · `M` mobile · `C` contracts/cross-app; `<prefix><phase>.<n>`. Rules: guides/general/scope-and-issues.md. Product rules: guides/general/domain-rules.md.

**125 issues** — Cross-app / DevOps: 6 (13 d), Backend (apps/api): 45 (77.5 d), Web (apps/web): 37 (68 d), Mobile (apps/mobile): 37 (70 d).

## Timeline

Computed from each issue's estimate and blockers, assuming **one person per track** working 5 days a week and starting an issue only when all its blockers are merged. Total: **18 weeks**. Re-run the plan when estimates change.

| Week | Cross-app / DevOps | Backend (apps/api)              | Web (apps/web)               | Mobile (apps/mobile)   |
| ---- | ------------------ | ------------------------------- | ---------------------------- | ---------------------- |
| 1    | C0.1, C0.2, C0.3   | A0.2, A0.3, A0.4, A0.5          | W0.1, W0.2, W0.3, W0.4, W0.6 | M0.1, M0.2, M0.3       |
| 2    | C0.3               | A0.5, A1.1, A1.2, A1.3          | W0.4, W0.5                   | M0.4, M0.5             |
| 3    | —                  | A1.3, A1.4, A1.5                | W1.1                         | M1.1                   |
| 4    | —                  | A1.5, A1.6, A1.7, A1.8          | W1.1, W1.2, W1.3             | M1.1, M1.2, M1.3       |
| 5    | —                  | A1.8, A1.9, A1.10, A1.11, A1.12 | W1.4, W1.5, W1.6             | M1.4, M1.5, M1.6       |
| 6    | —                  | A1.12, A1.13, A2.1              | W1.6, W1.7, W1.8             | M1.6, M1.7, M1.8       |
| 7    | —                  | A2.1, A2.2, A2.3                | W2.1, W2.2                   | M2.1, M2.2             |
| 8    | —                  | A2.3, A2.4, A2.5                | W2.3                         | M2.3                   |
| 9    | —                  | A2.5, A2.6, A2.7                | W2.3, W2.4, W2.8             | M2.3, M2.4, M2.8       |
| 10   | —                  | A2.7, A2.8, A2.9, A3.1          | W2.5, W2.6, W2.8             | M2.5, M2.6, M2.8       |
| 11   | —                  | A3.2, A3.3, A3.4                | W2.6, W2.7, W2.9, W3.1       | M2.6, M2.7, M2.9, M3.1 |
| 12   | —                  | A3.4, A4.1, A4.2, A4.3          | W3.1, W3.2                   | M3.1, M3.2, M3.3       |
| 13   | —                  | A4.4, A4.5, A5.1, A5.2          | W3.3, W3.4, W4.1             | M3.3, M3.4, M4.1       |
| 14   | —                  | A5.2, A5.3, A5.4                | W4.1, W4.2, W4.3, W5.1       | M4.1, M4.2, M4.3, M5.1 |
| 15   | C6.2               | A5.4, A5.5, A6.1, A6.2, A6.3    | W5.1, W5.2, W5.3             | M5.1, M5.2, M5.3       |
| 16   | C6.1, C6.2         | A6.4, A6.5                      | W5.3, W5.4, W6.1, W6.2       | M5.3, M5.4, M6.1, M6.2 |
| 17   | C6.3               | —                               | W6.2, W6.3                   | M6.2, M6.3, M6.4       |
| 18   | C6.3               | —                               | —                            | —                      |

## Critical path

C0.1 → A1.1 → A1.9 → A1.10 → A4.1 → A4.2 → A4.3 → A5.3 → M5.3 → M6.2 → M6.4 → C6.3 (ends week 18). A delay on any of these delays the launch.

## Phase 0 — Platform

| ID                                                                                 | Title                                                               | Pri | Est   | Weeks | Blocked by | Blocks           |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------- | --- | ----- | ----- | ---------- | ---------------- |
| [C0.1](cross/C0.1-contracts-layout-and-shared-enums.md)                            | Contracts layout and shared enums                                   | P0  | 1 d   | 1     | —          | A1.1, M0.5, W0.5 |
| [C0.2](cross/C0.2-observability-baseline-sentry-and-posthog.md)                    | Observability baseline: Sentry and PostHog                          | P1  | 2 d   | 1     | —          | C0.3             |
| [C0.3](cross/C0.3-environments-and-deployment-staging-prod.md)                     | Environments and deployment (staging, prod)                         | P0  | 3 d   | 1–2   | C0.2       | M6.4             |
| [A0.2](api/A0.2-clock-provider-and-request-context.md)                             | Clock provider and request context                                  | P0  | 1 d   | 1     | —          | A0.4, A1.2       |
| [A0.3](api/A0.3-health-endpoints.md)                                               | Health endpoints                                                    | P0  | 0.5 d | 1     | —          | —                |
| [A0.4](api/A0.4-prayer-times-kit-adhan.md)                                         | Prayer times kit (adhan)                                            | P0  | 2 d   | 1     | A0.2       | A0.5, A1.7, A1.8 |
| [A0.5](api/A0.5-day-blocks-engine.md)                                              | Day blocks engine                                                   | P0  | 2 d   | 1–2   | A0.4       | A1.9             |
| [W0.1](web/W0.1-app-shell-top-bar-navigation-and-the-layout.md)                    | App shell: top bar, navigation and the `_app` layout                | P0  | 2 d   | 1     | —          | W1.3, W2.5       |
| [W0.2](web/W0.2-arabic-string-catalogue-and-formatting-helpers.md)                 | Arabic string catalogue and formatting helpers                      | P0  | 1.5 d | 1     | —          | W1.1             |
| [W0.3](web/W0.3-shadcn-starter-set-and-brand-theme-check.md)                       | shadcn starter set and brand theme check                            | P0  | 1 d   | 1     | —          | W0.4             |
| [W0.4](web/W0.4-toasts-with-undo-and-the-dirty-dialog-guard.md)                    | Toasts with Undo and the dirty-dialog guard                         | P0  | 1 d   | 1–2   | W0.3       | W2.1             |
| [W0.5](web/W0.5-api-client-csrf-refresh-once-typed-errors.md)                      | API client: CSRF, refresh-once, typed errors                        | P0  | 1 d   | 2     | C0.1       | W1.1, W1.3       |
| [W0.6](web/W0.6-landing-page.md)                                                   | Landing page                                                        | P1  | 1.5 d | 1     | —          | W1.1             |
| [M0.1](mobile/M0.1-app-shell-three-tabs-header-with-timer-quick-add-and-avatar.md) | App shell: three tabs, header with timer, quick add and avatar menu | P0  | 2 d   | 1     | —          | M1.3, M2.5       |
| [M0.2](mobile/M0.2-arabic-string-catalogue-and-formatting-helpers.md)              | Arabic string catalogue and formatting helpers                      | P0  | 1 d   | 1     | —          | M1.1             |
| [M0.3](mobile/M0.3-react-native-reusables-primitives-and-brand-components.md)      | react-native-reusables primitives and brand components              | P0  | 2 d   | 1     | —          | M0.4             |
| [M0.4](mobile/M0.4-toasts-with-undo-and-the-dirty-sheet-guard.md)                  | Toasts with Undo and the dirty-sheet guard                          | P0  | 1 d   | 2     | M0.3       | M2.1             |
| [M0.5](mobile/M0.5-api-client-bearer-refresh-once-secure-storage.md)               | API client: bearer, refresh-once, secure storage                    | P0  | 1.5 d | 2     | C0.1       | M1.1, M1.3       |

## Phase 1 — Foundation and access (E1, E2, E14)

| ID                                                                             | Title                                                        | Pri | Est   | Weeks | Blocked by             | Blocks                              |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------ | --- | ----- | ----- | ---------------------- | ----------------------------------- |
| [A1.1](api/A1.1-users-module-tables-repository-domain.md)                      | Users module (tables, repository, domain)                    | P0  | 1.5 d | 2     | C0.1                   | A1.3, A1.9, A1.11, A2.1             |
| [A1.2](api/A1.2-token-kit-and-authenticated-guard.md)                          | Token kit and authenticated guard                            | P0  | 1.5 d | 2     | A0.2                   | A1.3, A1.7                          |
| [A1.3](api/A1.3-email-password-sign-up-sign-in-refresh-rotation-logout.md)     | Email/password sign-up, sign-in, refresh rotation, logout    | P0  | 3 d   | 2–3   | A1.1, A1.2             | A1.4, A1.5, A1.6                    |
| [A1.4](api/A1.4-google-sign-in-web-redirect-mobile-id-token.md)                | Google sign-in (web redirect + mobile ID token)              | P0  | 2 d   | 3     | A1.3                   | M1.1, W1.1                          |
| [A1.5](api/A1.5-password-reset-and-email-verification.md)                      | Password reset and email verification                        | P1  | 2 d   | 3–4   | A1.3                   | M1.2, W1.2                          |
| [A1.6](api/A1.6-me-endpoints-and-onboarding-state.md)                          | Me endpoints and onboarding state                            | P0  | 1 d   | 4     | A1.3                   | A1.8, M1.3, W1.3                    |
| [A1.7](api/A1.7-city-search-reverse-geocoding-and-location-preview.md)         | City search, reverse geocoding and location preview          | P0  | 2.5 d | 4     | A0.4, A1.2             | M1.4, W1.4                          |
| [A1.8](api/A1.8-user-settings-location-method-week-start-weekly-target.md)     | User settings: location, method, week start, weekly target   | P0  | 1.5 d | 4–5   | A0.4, A1.6             | A1.10, M1.4, M1.6, W1.4, W1.6       |
| [A1.9](api/A1.9-block-settings-focus-rest-per-block.md)                        | Block settings (focus / rest per block)                      | P0  | 1 d   | 5     | A0.5, A1.1             | A1.10                               |
| [A1.10](api/A1.10-days-api-prayer-times-and-blocks-per-date.md)                | Days API: prayer times and blocks per date                   | P0  | 1.5 d | 5     | A1.8, A1.9             | A1.13, A2.3, A2.5, A4.1, M1.5, W1.5 |
| [A1.11](api/A1.11-prayer-reminder-settings.md)                                 | Prayer reminder settings                                     | P0  | 1 d   | 5     | A1.1                   | A1.12                               |
| [A1.12](api/A1.12-push-kit-and-push-subscriptions.md)                          | Push kit and push subscriptions                              | P0  | 2 d   | 5–6   | A1.11                  | A1.13, M1.7, W1.7                   |
| [A1.13](api/A1.13-reminder-scheduler-and-delivery.md)                          | Reminder scheduler and delivery                              | P0  | 3 d   | 6     | A1.10, A1.12           | A2.9, A5.5, M1.8, W1.8              |
| [W1.1](web/W1.1-welcome-sign-in-and-sign-up-pages.md)                          | Sign-in and sign-up pages                                    | P0  | 2 d   | 3–4   | A1.4, W0.2, W0.5, W0.6 | W1.2                                |
| [W1.2](web/W1.2-forgot-password-reset-password-verify-email.md)                | Forgot password, reset password, verify email                | P1  | 1 d   | 4     | A1.5, W1.1             | —                                   |
| [W1.3](web/W1.3-session-query-and-route-guards.md)                             | Session query and route guards                               | P0  | 1 d   | 4     | A1.6, W0.1, W0.5       | W1.4, W1.5                          |
| [W1.4](web/W1.4-onboarding-flow-shell-and-step-2-location.md)                  | Onboarding flow shell and step 2: location                   | P0  | 2.5 d | 5     | A1.7, A1.8, W1.3       | W1.6, W2.4                          |
| [W1.5](web/W1.5-settings-page-and-your-day-blocks.md)                          | Settings page and "Your day" (blocks)                        | P0  | 1 d   | 5     | A1.10, W1.3            | W1.6, W1.7                          |
| [W1.6](web/W1.6-settings-location-prayer-method-week-start-weekly-target.md)   | Settings: location, prayer method, week start, weekly target | P0  | 1.5 d | 5–6   | A1.8, W1.4, W1.5       | W6.1                                |
| [W1.7](web/W1.7-prayer-reminders-settings-permission-and-web-push.md)          | Prayer reminders: settings, permission and web push          | P0  | 3 d   | 6     | A1.12, W1.5            | W1.8, W2.9                          |
| [W1.8](web/W1.8-in-app-prayer-banner.md)                                       | In-app prayer banner                                         | P1  | 1 d   | 6     | A1.13, W1.7            | —                                   |
| [M1.1](mobile/M1.1-sign-in-with-google-and-email.md)                           | Sign-in with Google and email                                | P0  | 2.5 d | 3–4   | A1.4, M0.2, M0.5       | M1.2                                |
| [M1.2](mobile/M1.2-register-and-forgot-password.md)                            | Register and forgot password                                 | P1  | 1 d   | 4     | A1.5, M1.1             | —                                   |
| [M1.3](mobile/M1.3-session-store-and-navigation-guards.md)                     | Session store and navigation guards                          | P0  | 1 d   | 4     | A1.6, M0.1, M0.5       | M1.4, M1.5                          |
| [M1.4](mobile/M1.4-onboarding-step-2-location.md)                              | Onboarding step 2: location                                  | P0  | 2.5 d | 5     | A1.7, A1.8, M1.3       | M1.6, M2.4                          |
| [M1.5](mobile/M1.5-settings-screen-and-your-day-blocks.md)                     | Settings screen and "Your day" (blocks)                      | P0  | 1 d   | 5     | A1.10, M1.3            | M1.6, M1.7                          |
| [M1.6](mobile/M1.6-settings-location-method-week-start-weekly-target-theme.md) | Settings: location, method, week start, weekly target, theme | P0  | 1.5 d | 5–6   | A1.8, M1.4, M1.5       | M6.1                                |
| [M1.7](mobile/M1.7-prayer-reminders-settings-and-expo-push.md)                 | Prayer reminders: settings and Expo push                     | P0  | 2.5 d | 6     | A1.12, M1.5            | M1.8, M2.9                          |
| [M1.8](mobile/M1.8-in-app-prayer-banner.md)                                    | In-app prayer banner                                         | P1  | 1 d   | 6     | A1.13, M1.7            | —                                   |

## Phase 2 — Plan and act (E3–E6)

| ID                                                                          | Title                                                             | Pri | Est   | Weeks | Blocked by  | Blocks                       |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------- | --- | ----- | ----- | ----------- | ---------------------------- |
| [A2.1](api/A2.1-areas-and-sub-categories.md)                                | Areas and sub-categories                                          | P0  | 2 d   | 6–7   | A1.1        | A2.2, M2.1, W2.1             |
| [A2.2](api/A2.2-tasks-with-derived-state.md)                                | Tasks with derived state                                          | P0  | 2 d   | 7     | A2.1        | A2.3, A2.5, M2.2, W2.2       |
| [A2.3](api/A2.3-weekly-plan-create-and-read.md)                             | Weekly plan: create and read                                      | P0  | 3 d   | 7–8   | A1.10, A2.2 | A2.4, A3.4, A6.5             |
| [A2.4](api/A2.4-arrange-it-for-me-allocation.md)                            | "Arrange it for me" allocation                                    | P0  | 2 d   | 8     | A2.3        | A2.7, A3.2, M2.3, W2.3       |
| [A2.5](api/A2.5-sessions-manual-log-list-delete-and-restore.md)             | Sessions: manual log, list, delete and restore                    | P0  | 3 d   | 8–9   | A1.10, A2.2 | A2.6, M2.8, W2.8             |
| [A2.6](api/A2.6-server-side-timer.md)                                       | Server-side timer                                                 | P0  | 3 d   | 9     | A2.5        | A2.7, A2.9, A6.3             |
| [A2.7](api/A2.7-today-aggregate-endpoint.md)                                | Today aggregate endpoint                                          | P0  | 2 d   | 9–10  | A2.4, A2.6  | A2.8, A3.1, A4.5, M2.5, W2.5 |
| [A2.8](api/A2.8-focus-recommendation.md)                                    | Focus recommendation                                              | P0  | 1 d   | 10    | A2.7        | M2.6, W2.6                   |
| [A2.9](api/A2.9-reminder-notifications-act-on-the-running-timer.md)         | Reminder notifications act on the running timer                   | P1  | 1 d   | 10    | A1.13, A2.6 | M2.9, W2.9                   |
| [W2.1](web/W2.1-area-editor.md)                                             | Area editor                                                       | P0  | 1.5 d | 7     | A2.1, W0.4  | W2.2                         |
| [W2.2](web/W2.2-quick-add-and-task-editor.md)                               | Quick add and task editor                                         | P0  | 2 d   | 7     | A2.2, W2.1  | W2.3, W2.8                   |
| [W2.3](web/W2.3-plan-form-goal-goal-tasks-9-points-schedule-mode.md)        | Plan form (goal, goal tasks, 9 points, schedule mode)             | P0  | 3.5 d | 8–9   | A2.4, W2.2  | W2.4, W3.1, W3.4             |
| [W2.4](web/W2.4-onboarding-step-3-plan-the-first-week.md)                   | Onboarding step 3: plan the first week                            | P0  | 1 d   | 9     | W1.4, W2.3  | —                            |
| [W2.5](web/W2.5-today-header-time-blocked-agenda-side-column-prayer-gap.md) | Today: header, time-blocked agenda, side column, prayer-gap state | P0  | 2.5 d | 10    | A2.7, W0.1  | W2.6, W4.1                   |
| [W2.6](web/W2.6-today-focus-panel.md)                                       | Today: focus panel                                                | P0  | 3 d   | 10–11 | A2.8, W2.5  | W2.7                         |
| [W2.7](web/W2.7-live-timer-in-the-top-bar-and-the-finish-question.md)       | Live timer in the top bar and the finish question                 | P0  | 2 d   | 11    | W2.6        | —                            |
| [W2.8](web/W2.8-log-work-dialog.md)                                         | Log work dialog                                                   | P0  | 3 d   | 9–10  | A2.5, W2.2  | W3.2                         |
| [W2.9](web/W2.9-notification-actions-on-the-running-timer-web.md)           | Notification actions on the running timer (web)                   | P1  | 1 d   | 11    | A2.9, W1.7  | —                            |
| [M2.1](mobile/M2.1-area-editor-sheet.md)                                    | Area editor sheet                                                 | P0  | 1.5 d | 7     | A2.1, M0.4  | M2.2                         |
| [M2.2](mobile/M2.2-quick-add-and-task-editor.md)                            | Quick add and task editor                                         | P0  | 2 d   | 7     | A2.2, M2.1  | M2.3, M2.8                   |
| [M2.3](mobile/M2.3-plan-form.md)                                            | Plan form                                                         | P0  | 3.5 d | 8–9   | A2.4, M2.2  | M2.4, M3.1, M3.4             |
| [M2.4](mobile/M2.4-onboarding-step-3.md)                                    | Onboarding step 3                                                 | P0  | 1 d   | 9     | M1.4, M2.3  | —                            |
| [M2.5](mobile/M2.5-today-header-time-blocked-agenda-prayer-gap-state.md)    | Today: header, time-blocked agenda, prayer-gap state              | P0  | 2.5 d | 10    | A2.7, M0.1  | M2.6, M4.1, M6.3             |
| [M2.6](mobile/M2.6-today-focus-panel.md)                                    | Today: focus panel                                                | P0  | 3 d   | 10–11 | A2.8, M2.5  | M2.7                         |
| [M2.7](mobile/M2.7-header-timer-and-the-finish-question.md)                 | Header timer and the finish question                              | P0  | 2 d   | 11    | M2.6        | —                            |
| [M2.8](mobile/M2.8-log-work-sheet.md)                                       | Log work sheet                                                    | P0  | 3 d   | 9–10  | A2.5, M2.2  | M3.2                         |
| [M2.9](mobile/M2.9-notification-actions-on-the-running-timer-mobile.md)     | Notification actions on the running timer (mobile)                | P1  | 1 d   | 11    | A2.9, M1.7  | —                            |

## Phase 3 — Review (E7, E10)

| ID                                                                   | Title                                                | Pri | Est   | Weeks | Blocked by       | Blocks           |
| -------------------------------------------------------------------- | ---------------------------------------------------- | --- | ----- | ----- | ---------------- | ---------------- |
| [A3.1](api/A3.1-week-page-data.md)                                   | Week page data                                       | P0  | 2 d   | 10    | A2.7             | A3.3, M3.1, W3.1 |
| [A3.2](api/A3.2-mid-week-rebalance.md)                               | Mid-week rebalance                                   | P0  | 2 d   | 11    | A2.4             | A5.3, M3.3, W3.3 |
| [A3.3](api/A3.3-wrap-up-recap.md)                                    | Wrap-up recap                                        | P0  | 1 d   | 11    | A3.1             | A3.4             |
| [A3.4](api/A3.4-complete-the-week-verdict-carry-over-next-plan.md)   | Complete the week: verdict, carry-over, next plan    | P0  | 2.5 d | 11–12 | A2.3, A3.3       | M3.4, W3.4       |
| [W3.1](web/W3.1-week-page-header-summary-weekly-plan-side-column.md) | Week page: header, summary, weekly plan, side column | P0  | 2.5 d | 11–12 | A3.1, W2.3       | W3.2, W3.3, W3.4 |
| [W3.2](web/W3.2-weekly-time-log-grid.md)                             | Weekly time log grid                                 | P0  | 3 d   | 12    | W2.8, W3.1       | —                |
| [W3.3](web/W3.3-rebalance-drawer.md)                                 | Rebalance drawer                                     | P0  | 1.5 d | 13    | A3.2, W3.1       | —                |
| [W3.4](web/W3.4-wrap-up-flow.md)                                     | Wrap-up flow                                         | P0  | 3 d   | 13    | A3.4, W2.3, W3.1 | —                |
| [M3.1](mobile/M3.1-week-tab-header-summary-plan.md)                  | Week tab: header, summary, plan                      | P0  | 2.5 d | 11–12 | A3.1, M2.3       | M3.2, M3.3, M3.4 |
| [M3.2](mobile/M3.2-time-log-one-day-at-a-time.md)                    | Time log, one day at a time                          | P0  | 2.5 d | 12    | M2.8, M3.1       | —                |
| [M3.3](mobile/M3.3-rebalance-sheet.md)                               | Rebalance sheet                                      | P0  | 1.5 d | 12–13 | A3.2, M3.1       | —                |
| [M3.4](mobile/M3.4-wrap-up-flow.md)                                  | Wrap-up flow                                         | P0  | 3 d   | 13    | A3.4, M2.3, M3.1 | —                |

## Phase 4 — Habits (E8)

| ID                                                                   | Title                                              | Pri | Est   | Weeks | Blocked by | Blocks                       |
| -------------------------------------------------------------------- | -------------------------------------------------- | --- | ----- | ----- | ---------- | ---------------------------- |
| [A4.1](api/A4.1-habits-create-edit-archive.md)                       | Habits: create, edit, archive                      | P0  | 1.5 d | 12    | A1.10      | A4.2                         |
| [A4.2](api/A4.2-habit-check-off-and-undo.md)                         | Habit check-off and undo                           | P0  | 1 d   | 12    | A4.1       | A4.3                         |
| [A4.3](api/A4.3-forgiving-streaks-and-yearly-history.md)             | Forgiving streaks and yearly history               | P0  | 2 d   | 12    | A4.2       | A4.4, A4.5, A5.3, M4.1, W4.1 |
| [A4.4](api/A4.4-slipping-habits.md)                                  | Slipping habits                                    | P2  | 0.5 d | 13    | A4.3       | —                            |
| [A4.5](api/A4.5-habits-on-today-and-habit-time-focus.md)             | Habits on Today and habit-time focus               | P1  | 1 d   | 13    | A2.7, A4.3 | A5.1, A6.4, M4.3, W4.3       |
| [W4.1](web/W4.1-habits-editor-today-strip-and-agenda-slices.md)      | Habits: editor, Today strip and agenda slices      | P0  | 2.5 d | 13–14 | A4.3, W2.5 | W4.2, W4.3, W5.1             |
| [W4.2](web/W4.2-habit-sheet-streaks-week-dots-and-yearly-heatmap.md) | Habit sheet: streaks, week dots and yearly heatmap | P1  | 2 d   | 14    | W4.1       | —                            |
| [W4.3](web/W4.3-habit-time-on-the-focus-panel.md)                    | Habit time on the focus panel                      | P1  | 0.5 d | 14    | A4.5, W4.1 | —                            |
| [M4.1](mobile/M4.1-habits-editor-today-card-and-agenda-slices.md)    | Habits: editor, Today card and agenda slices       | P0  | 2.5 d | 13–14 | A4.3, M2.5 | M4.2, M4.3, M5.1, M6.3       |
| [M4.2](mobile/M4.2-habit-sheet-with-yearly-heatmap.md)               | Habit sheet with yearly heatmap                    | P1  | 2 d   | 14    | M4.1       | —                            |
| [M4.3](mobile/M4.3-habit-time-on-the-focus-panel.md)                 | Habit time on the focus panel                      | P1  | 0.5 d | 14    | A4.5, M4.1 | —                            |

## Phase 5 — Close and insights (E9, E11)

| ID                                                          | Title                                   | Pri | Est   | Weeks | Blocked by | Blocks                 |
| ----------------------------------------------------------- | --------------------------------------- | --- | ----- | ----- | ---------- | ---------------------- |
| [A5.1](api/A5.1-daily-close.md)                             | Daily Close                             | P1  | 2 d   | 13    | A4.5       | A5.2, A6.1, M5.1, W5.1 |
| [A5.2](api/A5.2-share-image-rendering-and-signed-links.md)  | Share image rendering and signed links  | P2  | 3 d   | 13–14 | A5.1       | M5.2, W5.2             |
| [A5.3](api/A5.3-insights-figures-for-a-period.md)           | Insights: figures for a period          | P1  | 3 d   | 14    | A3.2, A4.3 | A5.4, M5.3, W5.3       |
| [A5.4](api/A5.4-insight-observations.md)                    | Insight observations                    | P1  | 1.5 d | 14–15 | A5.3       | M5.4, W5.4             |
| [A5.5](api/A5.5-mute-reminders-for-today.md)                | Mute reminders for today                | P2  | 0.5 d | 15    | A1.13      | —                      |
| [W5.1](web/W5.1-daily-close-and-the-evening-review-card.md) | Daily Close and the evening review card | P1  | 2.5 d | 14–15 | A5.1, W4.1 | W5.2, W6.2             |
| [W5.2](web/W5.2-share-dialog.md)                            | Share dialog                            | P2  | 1.5 d | 15    | A5.2, W5.1 | C6.2                   |
| [W5.3](web/W5.3-insights-page.md)                           | Insights page                           | P1  | 3 d   | 15–16 | A5.3       | W5.4, W6.2, W6.3       |
| [W5.4](web/W5.4-insight-observations.md)                    | Insight observations                    | P1  | 1 d   | 16    | A5.4, W5.3 | C6.1                   |
| [M5.1](mobile/M5.1-daily-close.md)                          | Daily Close                             | P1  | 2.5 d | 14–15 | A5.1, M4.1 | M5.2, M6.2             |
| [M5.2](mobile/M5.2-share-the-day.md)                        | Share the day                           | P2  | 1.5 d | 15    | A5.2, M5.1 | C6.2                   |
| [M5.3](mobile/M5.3-insights-tab.md)                         | Insights tab                            | P1  | 3 d   | 15–16 | A5.3       | M5.4, M6.2             |
| [M5.4](mobile/M5.4-insight-observations.md)                 | Insight observations                    | P1  | 1 d   | 16    | A5.4, M5.3 | C6.1                   |

## Phase 6 — Hardening (E12, E13, NFRs)

| ID                                                                         | Title                                                    | Pri | Est   | Weeks | Blocked by                         | Blocks     |
| -------------------------------------------------------------------------- | -------------------------------------------------------- | --- | ----- | ----- | ---------------------------------- | ---------- |
| [C6.1](cross/C6.1-calm-tone-copy-review.md)                                | Calm-tone copy review                                    | P1  | 2 d   | 16    | M5.4, W5.4                         | C6.3       |
| [C6.2](cross/C6.2-end-to-end-tests-of-the-core-loop-playwright-maestro.md) | End-to-end tests of the core loop (Playwright + Maestro) | P1  | 3 d   | 15–16 | M5.2, W5.2                         | C6.3       |
| [C6.3](cross/C6.3-launch-checklist-and-release.md)                         | Launch checklist and release                             | P0  | 2 d   | 17–18 | A6.4, C6.1, C6.2, M6.4, W6.2, W6.3 | —          |
| [A6.1](api/A6.1-data-export.md)                                            | Data export                                              | P1  | 1.5 d | 15    | A5.1                               | A6.2       |
| [A6.2](api/A6.2-account-deletion.md)                                       | Account deletion                                         | P0  | 1 d   | 15    | A6.1                               | M6.1, W6.1 |
| [A6.3](api/A6.3-rate-limits-per-nfr-10.md)                                 | Rate limits per NFR-10                                   | P1  | 1 d   | 15    | A2.6                               | —          |
| [A6.4](api/A6.4-performance-today-under-load.md)                           | Performance: /today under load                           | P1  | 1.5 d | 16    | A4.5                               | C6.3       |
| [A6.5](api/A6.5-archive-an-area.md)                                        | Archive an area                                          | P2  | 1 d   | 16    | A2.3                               | —          |
| [W6.1](web/W6.1-settings-account-export-delete.md)                         | Settings: account, export, delete                        | P0  | 1.5 d | 16    | A6.2, W1.6                         | —          |
| [W6.2](web/W6.2-accessibility-audit-and-fixes.md)                          | Accessibility audit and fixes                            | P0  | 2 d   | 16–17 | W5.1, W5.3                         | C6.3       |
| [W6.3](web/W6.3-performance-budget.md)                                     | Performance budget                                       | P1  | 1 d   | 17    | W5.3                               | C6.3       |
| [M6.1](mobile/M6.1-settings-account-export-delete.md)                      | Settings: account, export, delete                        | P0  | 1.5 d | 16    | A6.2, M1.6                         | —          |
| [M6.2](mobile/M6.2-accessibility-pass-voiceover-talkback.md)               | Accessibility pass (VoiceOver, TalkBack)                 | P0  | 2 d   | 16–17 | M5.1, M5.3                         | M6.4       |
| [M6.3](mobile/M6.3-offline-reading-and-the-offline-banner.md)              | Offline reading and the offline banner                   | P1  | 2 d   | 17    | M2.5, M4.1                         | —          |
| [M6.4](mobile/M6.4-store-release-eas-listings-privacy.md)                  | Store release: EAS, listings, privacy                    | P0  | 2 d   | 17    | C0.3, M6.2                         | C6.3       |
