# Module map

Modules in creation order (status-code blocks are assigned by the generator in that order; `health` is created first but uses block 50800, below the generator's first block, so `users` keeps 51000). Arrows = "depends on
the domain module of".

| Module      | Owns tables                                                 | Depends on                                                          | Scope(s)                    | Issue(s)                |
| ----------- | ----------------------------------------------------------- | ------------------------------------------------------------------- | --------------------------- | ----------------------- |
| `health`    | —                                                           | —                                                                   | public                      | A0.3                    |
| `users`     | users, user_settings, user_avatars                          | —                                                                   | user, public (picture)      | A1.1, A1.8              |
| `auth`      | refresh_tokens, auth_tokens                                 | users                                                               | public, user                | A1.3–A1.6               |
| `locations` | geocode_cache                                               | users                                                               | user                        | A1.7                    |
| `blocks`    | block_settings                                              | —                                                                   | user                        | A1.9                    |
| `days`      | —                                                           | users, blocks                                                       | user                        | A1.10                   |
| `reminders` | reminder_settings, push_subscriptions, reminder_deliveries  | users, days, sessions                                               | user                        | A1.11–A1.13, A2.9, A5.5 |
| `areas`     | areas, sub_categories                                       | —                                                                   | user                        | A2.1, A6.5              |
| `tasks`     | tasks                                                       | areas                                                               | user                        | A2.2                    |
| `notes`     | notes                                                       | areas, tasks                                                        | user                        | —                       |
| `plans`     | weekly_plans, plan_points, plan_goal_tasks, plan_rebalances | users, areas, tasks, days                                           | user                        | A2.3, A2.4, A3.2        |
| `dayparts`  | dayparts                                                    | users, areas, days, plans                                           | user                        | —                       |
| `sessions`  | sessions, active_timers                                     | users, areas, tasks, days                                           | public (action token), user | A2.5, A2.6, A2.9        |
| `today`     | —                                                           | users, days, plans, dayparts, sessions, tasks, habits               | user                        | A2.7, A2.8, A4.5        |
| `weeks`     | —                                                           | users, plans, sessions, tasks, days, dayparts, habits, closes       | user                        | A3.1, A3.3              |
| `reviews`   | weekly_reviews                                              | plans, tasks                                                        | user                        | A3.3                    |
| `habits`    | habits, habit_checks                                        | users, days                                                         | user                        | A4.1–A4.4               |
| `closes`    | daily_closes, share_images                                  | users, days, sessions, habits, tasks, plans                         | user, public (signed image) | A5.1, A5.2              |
| `insights`  | —                                                           | areas, users, sessions, plans, habits, days, tasks, closes, reviews | user                        | A5.3, A5.4              |
| `account`   | —                                                           | every module above                                                  | user                        | A6.1, A6.2              |

Kits added by the issues: `common/token` (A1.2), `common/prayer` (A0.4, A0.5), `common/geocoding` (A1.7),
`common/push` (A1.12), `common/render` (A5.2), `common/cache` (A2.7).
