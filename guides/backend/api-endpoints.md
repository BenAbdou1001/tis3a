# API endpoints

Base path `/v1`. Scope **P** = public (`@AppPublic`, stricter rate limit), **U** = signed-in user. Every response body
is `{ data }` (lists: `{ data, total, page, pageSize }` or `{ data }` for bounded lists); every error is the envelope in
[exceptions-status-codes](exceptions-status-codes.md). Dates are `YYYY-MM-DD` local dates; instants are ISO-8601 UTC.

| Method | Path                                             | Scope | Does                                                                                         | Issue      |
| ------ | ------------------------------------------------ | ----- | -------------------------------------------------------------------------------------------- | ---------- |
| GET    | `/healthz`, `/readyz`                            | P     | liveness; readiness (DB reachable)                                                           | A0.3       |
| POST   | `/auth/register`                                 | P     | email/password sign-up                                                                       | A1.3       |
| POST   | `/auth/login`                                    | P     | email/password sign-in                                                                       | A1.3       |
| POST   | `/auth/refresh`                                  | P     | rotate refresh token                                                                         | A1.3       |
| POST   | `/auth/logout`                                   | P     | revoke the token family, clear cookies                                                       | A1.3       |
| GET    | `/auth/google`                                   | P     | start Google redirect (state + PKCE)                                                         | A1.4       |
| GET    | `/auth/google/callback`                          | P     | finish Google redirect, set cookies, redirect to web                                         | A1.4       |
| POST   | `/auth/google/token`                             | P     | mobile: Google ID token → tokens                                                             | A1.4       |
| POST   | `/auth/password/forgot`                          | P     | send reset email (same answer for unknown emails)                                            | A1.5       |
| POST   | `/auth/password/reset`                           | P     | set a new password with a reset token                                                        | A1.5       |
| POST   | `/auth/email/verify`                             | P     | verify email with a token                                                                    | A1.5       |
| GET    | `/me`                                            | U     | current user + settings + onboarding state                                                   | A1.6       |
| PATCH  | `/me`                                            | U     | display name, locale, theme                                                                  | A1.6       |
| PUT    | `/me/settings`                                   | U     | location, method, madhab, high-lat rule, prayer minutes, days off, week start, weekly target | A1.8       |
| PUT    | `/me/password`                                   | U     | change the password (current one asked), end every other session                             | A1.5       |
| PUT    | `/me/avatar`                                     | U     | upload a profile picture (base64 JPEG) → `MeDto`                                             | —          |
| DELETE | `/me/avatar`                                     | U     | remove the profile picture → `MeDto`                                                         | —          |
| GET    | `/avatars/:key.jpg`                              | P     | an uploaded picture, by its unguessable key                                                  | —          |
| POST   | `/me/onboarding/complete`                        | U     | mark onboarding done                                                                         | A1.6       |
| GET    | `/locations/search?q=`                           | U     | city search (cached Nominatim)                                                               | A1.7       |
| GET    | `/locations/reverse?lat=&lng=`                   | U     | coordinates → city + timezone                                                                | A1.7       |
| GET    | `/locations/preview?lat=&lng=&timezone=&method=` | U     | today's 5 prayer times for a candidate location                                              | A1.7       |
| GET    | `/blocks/settings`                               | U     | 10 block types                                                                               | A1.9       |
| PUT    | `/blocks/settings`                               | U     | set block types                                                                              | A1.9       |
| GET    | `/days/get/:date`                                | U     | prayer times + 10 blocks for a date                                                          | A1.10      |
| GET    | `/days/range?from=&to=`                          | U     | same for ≤ 42 days                                                                           | A1.10      |
| GET    | `/reminders/settings`                            | U     | reminder settings                                                                            | A1.11      |
| PUT    | `/reminders/settings`                            | U     | update reminder settings                                                                     | A1.11      |
| POST   | `/reminders/mute-today`                          | U     | mute until next Fajr (that Fajr is reminded) → settings                                      | A2.9       |
| DELETE | `/reminders/mute-today`                          | U     | unmute → settings                                                                            | A2.9       |
| POST   | `/reminders/subscriptions`                       | U     | register a web push subscription or Expo token                                               | A1.12      |
| DELETE | `/reminders/subscriptions`                       | U     | unregister (by endpoint/token)                                                               | A1.12      |
| GET    | `/reminders/vapid-key`                           | U     | VAPID public key for the web client                                                          | A1.11      |
| GET    | `/reminders/due`                                 | U     | in-app banner: next due reminder                                                             | A1.13      |
| GET    | `/areas/list`                                    | U     | areas with sub-categories                                                                    | A2.1       |
| POST   | `/areas/create`                                  | U     | create area                                                                                  | A2.1       |
| PUT    | `/areas/update/:id`                              | U     | rename, recolor, reorder, sub-categories                                                     | A2.1       |
| POST   | `/areas/archive/:id`                             | U     | archive (P2)                                                                                 | A6.5       |
| GET    | `/tasks/list`                                    | U     | tasks (filters: area, thisWeek, open) with derived state                                     | A2.2       |
| POST   | `/tasks/create`                                  | U     | create task                                                                                  | A2.2       |
| PUT    | `/tasks/update/:id`                              | U     | edit task, flags, done                                                                       | A2.2       |
| DELETE | `/tasks/delete/:id`                              | U     | delete task                                                                                  | A2.2       |
| GET    | `/notes/list`                                    | U     | open notes, newest first (≤ 200)                                                             | —          |
| POST   | `/notes/create`                                  | U     | write a note on an area, or a general one                                                    | —          |
| PUT    | `/notes/update/:id`                              | U     | edit, move, tick off or bring back a note                                                    | —          |
| DELETE | `/notes/delete/:id`                              | U     | delete a note                                                                                | —          |
| POST   | `/notes/to-task/:id`                             | U     | turn a note into a task of this week → `TaskDto`                                             | —          |
| GET    | `/plans/get/:weekStart`                          | U     | the plan of a week (or `null`)                                                               | A2.3       |
| POST   | `/plans/create`                                  | U     | create a week plan (goal, goal tasks, points, mode)                                          | A2.3       |
| GET    | `/plans/schedule/:weekStart`                     | U     | per day, per block: assigned area and session length (arrange)                               | A2.4       |
| POST   | `/plans/rebalance/:weekStart`                    | U     | rebalance from today                                                                         | A3.2       |
| GET    | `/sessions/list?from=&to=`                       | U     | sessions in a range (≤ 42 days)                                                              | A2.5       |
| POST   | `/sessions/create`                               | U     | manual log                                                                                   | A2.5       |
| DELETE | `/sessions/delete/:id`                           | U     | soft delete (Undo)                                                                           | A2.5       |
| POST   | `/sessions/restore/:id`                          | U     | undo a delete                                                                                | A2.5       |
| PUT    | `/dayparts/update/:block`                        | U     | divide a block (today, or `date` in this week) into parts                                    | —          |
| DELETE | `/dayparts/delete/:block`                        | U     | bring the suggestion of a block back (`?date=`, today by default)                            | —          |
| GET    | `/sessions/timer`                                | U     | the active timer or `null`                                                                   | A2.6       |
| POST   | `/sessions/timer/start`                          | U     | start (area, task, target, one-off)                                                          | A2.6       |
| PUT    | `/sessions/timer/task`                           | U     | pick, change or clear the timer's task; its time goes on                                     | —          |
| POST   | `/sessions/timer/pause`, `/resume`               | U     | pause / resume                                                                               | A2.6       |
| POST   | `/sessions/timer/stop`                           | U     | stop → session or "discarded"                                                                | A2.6       |
| POST   | `/sessions/timer/restore`                        | U     | undo a discard within 5 s                                                                    | A2.6       |
| POST   | `/sessions/timer/action`                         | P     | pause/stop from a reminder's action token (5 min, single use); 204                           | A2.9       |
| GET    | `/today`                                         | U     | Today aggregate                                                                              | A2.7       |
| GET    | `/weeks/get/:weekStart`                          | U     | Week page data, with the blocks of each day                                                  | A3.1       |
| GET    | `/weeks/recap/:weekStart`                        | U     | wrap-up recap                                                                                | A3.3       |
| POST   | `/weeks/share/:weekStart`                        | U     | request the share image of a week (format) → signed URL                                      | A5.2       |
| POST   | `/reviews/complete/:weekStart`                   | U     | verdict + carry-over + next plan                                                             | A3.3       |
| GET    | `/habits/list`                                   | U     | habits with today's state and streaks                                                        | A4.1, A4.3 |
| POST   | `/habits/create`                                 | U     | create habit                                                                                 | A4.1       |
| PUT    | `/habits/update/:id`                             | U     | edit habit                                                                                   | A4.1       |
| DELETE | `/habits/delete/:id`                             | U     | archive habit                                                                                | A4.1       |
| POST   | `/habits/check/:id`                              | U     | check off today (`?date=` yesterday, until today's Isha)                                     | A4.1       |
| DELETE | `/habits/check/:id`                              | U     | undo that check (same `?date=`)                                                              | A4.1       |
| GET    | `/habits/history/:id`                            | U     | 365 days with streak-at-date                                                                 | A4.3       |
| GET    | `/closes/preview/:date`                          | U     | Daily Close content                                                                          | A5.1       |
| POST   | `/closes/create`                                 | U     | close the day (quiet/share)                                                                  | A5.1       |
| POST   | `/closes/undo/:id`                               | U     | undo a close before it locks                                                                 | A5.1       |
| POST   | `/closes/share/:id`                              | U     | request a share image (format) → signed URL                                                  | A5.2       |
| GET    | `/share/:token.png`                              | P     | signed image (15 min)                                                                        | A5.2       |
| GET    | `/insights/get?from=&to=`                        | U     | Insights for a period: areas, prayer periods, days, goals, habits                            | A5.3, A5.4 |
| GET    | `/account/export?format=json\|csv`               | U     | download all data                                                                            | A6.1       |
| POST   | `/account/start-fresh`                           | U     | delete all the user made, keep account and settings (same phrase)                            | A6.1       |
| POST   | `/account/delete`                                | U     | delete account (confirmation phrase)                                                         | A6.1       |
