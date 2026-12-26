# Data model

PostgreSQL 17 through Drizzle. One table belongs to exactly one module (the module that owns the table also owns its
repository). Conventions: [database-drizzle](database-drizzle.md).

## Conventions

- Primary keys `uuid` (`defaultRandom()`), except join/setting tables keyed by their parents.
- `created_at` / `updated_at` `timestamptz not null default now()` on every entity table.
- Local dates are `date` (the user's day at write time); instants are `timestamptz` (UTC).
- Every user-owned row carries `user_id` (FK → `users.id`, `on delete cascade`) and every query filters on it.
- Enums are Postgres enums named `<thing>_enum`, values `snake_case`.
- Foreign keys across modules are declared in table files, in the direction of the module dependencies (enabled by A0.1).

## Enums

| Enum                      | Values                                                                                                                                                       |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `prayer_enum`             | `fajr`, `dhuhr`, `asr`, `maghrib`, `isha`                                                                                                                    |
| `block_enum`              | `before_fajr`, `after_fajr`, `before_dhuhr`, `after_dhuhr`, `before_asr`, `after_asr`, `before_maghrib`, `after_maghrib`, `before_isha`, `after_isha`        |
| `block_type_enum`         | `focus`, `rest`                                                                                                                                              |
| `calc_method_enum`        | `isna`, `mwl`, `egyptian`, `umm_al_qura`, `karachi`, `dubai`, `kuwait`, `qatar`, `singapore`, `turkey`, `tehran`, `moonsighting`, `algeria` (custom 18°/17°) |
| `madhab_enum`             | `shafi`, `hanafi`                                                                                                                                            |
| `high_lat_rule_enum`      | `middle_of_the_night`, `seventh_of_the_night`, `twilight_angle`                                                                                              |
| `swatch_enum`             | `violet`, `slate`, `ochre`, `rose`, `forest`, `teal`, `brick`, `khaki`                                                                                       |
| `schedule_mode_enum`      | `arrange`, `own`                                                                                                                                             |
| `plan_status_enum`        | `active`, `wrapped`                                                                                                                                          |
| `verdict_enum`            | `achieved`, `partly`, `not`                                                                                                                                  |
| `session_source_enum`     | `timer`, `manual`                                                                                                                                            |
| `close_mode_enum`         | `quiet`, `share`                                                                                                                                             |
| `share_format_enum`       | `story`, `post`                                                                                                                                              |
| `share_status_enum`       | `pending`, `ready`, `failed`                                                                                                                                 |
| `push_kind_enum`          | `webpush`, `expo`                                                                                                                                            |
| `delivery_status_enum`    | `scheduled`, `sent`, `failed`, `skipped`                                                                                                                     |
| `auth_token_purpose_enum` | `password_reset`, `email_verification`                                                                                                                       |

## Tables by module

### users

**users**: `id`, `email text not null` (lower-case, unique), `email_verified_at timestamptz null`, `display_name text not null`
(1–80), `avatar_url text null`, `google_sub text null unique`, `password_hash text null` (scrypt; null = Google only),
`locale text not null default 'ar'`, `onboarded_at timestamptz null`, timestamps.

**user_settings** (1:1, PK `user_id`): `lat numeric(8,5) null`, `lng numeric(8,5) null`, `city text null`,
`country_code char(2) null`, `timezone text null` (IANA), `calc_method calc_method_enum default 'isna'`,
`madhab madhab_enum default 'shafi'`, `high_lat_rule high_lat_rule_enum default 'middle_of_the_night'`,
`prayer_offsets jsonb` (minutes per prayer, all 0), `days_off smallint[] default '{}'` (weekdays without focus),
`week_start_dow smallint default 0` (0 = Monday … 6 = Sunday, check 0–6), `week_start_dow_next smallint null` and
`week_start_next_from date null` (a waiting week-start change, both null or both set), `weekly_target_minutes int default 1140`
(check 60–4200), `theme text default 'system'` (`light|dark|system`), `updated_at`.
Location columns are all null until onboarding step 2; all set together.

**user_avatars** (1:1, PK `user_id`): the uploaded profile picture as a JPEG in `bytea`, under a random key that changes with
every upload. `users.avatar_url` holds its public URL.

### auth

**refresh_tokens**: `id`, `user_id` FK, `family_id uuid not null`, `token_hash text not null unique` (sha256),
`client text not null` (`web|mobile`), `user_agent text null`, `expires_at`, `revoked_at null`, `created_at`.
Index `(family_id)`, `(user_id)`.

**auth_tokens**: `id`, `user_id` FK, `purpose auth_token_purpose_enum`, `token_hash text unique`, `expires_at`
(reset 1 h, verification 24 h), `used_at null`, `created_at`. Index `(user_id, purpose)`.

### locations

**geocode_cache**: `id`, `kind text` (`search|reverse`), `query_key text not null` (normalised query or
`lat,lng` at 3 dp), `locale text`, `results jsonb not null`, `created_at`. Unique `(kind, query_key, locale)`.
Entries older than 30 days are refreshed on use.

### blocks

**block_settings**: PK `(user_id, block)`, `block block_enum`, `type block_type_enum`, `updated_at`. The 10 default rows are
created lazily on the user's first read or write of the settings; no other module seeds them.

### areas

**areas**: `id`, `user_id` FK, `name text` (1–40), `swatch swatch_enum`, `position int`, `archived_at null`, timestamps.
Unique `(user_id, lower(name)) where archived_at is null`.

**sub_categories**: `id`, `area_id` FK cascade, `user_id` FK, `name text` (1–40), `position int`, timestamps.
Unique `(area_id, lower(name))`.

### tasks

**tasks**: `id`, `user_id` FK, `area_id` FK, `sub_category_id` FK null (`on delete set null`), `title text` (1–200),
`notes text null` (≤ 2000), `this_week bool default false`, `is_goal bool default false`, `done_at timestamptz null`,
timestamps. Index `(user_id, area_id)`, `(user_id, this_week) where done_at is null`.

### dayparts

**dayparts**: `user_id` FK, `local_date date`, `block block_enum`, `start_minute int` (the block's start, or the minute it was first
divided), `parts jsonb` (`[{ areaId | null = rest, minutes }]`, in order), `suggested_type block_type_enum`, `suggested_area_id` FK null
(what the settings and the plan gave when it was first divided), timestamps. PK `(user_id, local_date, block)`.

### notes

**notes**: `id`, `user_id` FK, `area_id` FK null (`on delete set null`; null = a general note), `text text` (1–200),
`done_at timestamptz null`, timestamps. Index `(user_id, created_at) where done_at is null`.

### plans

**weekly_plans**: `id`, `user_id` FK, `week_start date` (the user's week-start day), `goal_text text` (10–200),
`schedule_mode schedule_mode_enum`, `status plan_status_enum default 'active'`, timestamps. Unique `(user_id, week_start)`.

**plan_points**: PK `(plan_id, area_id)`, `user_id` FK, `points smallint` (check 0–9). Sum = 9 is enforced by the domain.

**plan_goal_tasks**: PK `(plan_id, task_id)` (`task_id` FK `on delete cascade`: deleting a task drops its goal link, the
plan stays), `user_id` FK, `position smallint`.

**plan_rebalances**: `id`, `plan_id` FK, `user_id` FK, `effective_date date`, `applied_at timestamptz`, `before jsonb` (areaId → points),
`after jsonb`. Index `(plan_id, applied_at)`.

### sessions

**sessions**: `id`, `user_id` FK, `area_id` FK, `sub_category_id` FK null (`on delete set null`), `task_id` FK null (`on delete set null`),
`started_at timestamptz`, `minutes int` (check 1–1440), `local_date date`, `block block_enum`,
`source session_source_enum`, `deleted_at null` (Undo window, purged after 1 day), `created_at`.
Index `(user_id, local_date) where deleted_at is null`.

**active_timers** (PK `user_id`): `area_id`, `sub_category_id null` (FK `on delete set null`), `task_id null`, `block block_enum`,
`started_at`, `target_minutes smallint null` (null = open), `paused_at null`, `paused_seconds int default 0`,
`one_off bool default false` ("this session only"), `discarded_at null` + `restore_token uuid null` (a stop under 300 s
hides the timer; restorable for 5 s), `pause_token_hash text null` + `stop_token_hash text null` +
`action_tokens_expire_at null` (sha256 of the last reminder's one-tap tokens, each single use, 5 min; A2.9), `created_at`.

### habits

**habits**: `id`, `user_id` FK, `name text` (1–40), `swatch swatch_enum`, `block block_enum`, `minutes smallint`
(check in 30, 60, 90), `position int`, `starts_on date null` (its first day; null in older rows), `archived_at null`, timestamps.

**habit_checks**: PK `(habit_id, local_date)`, `user_id` FK, `checked_at timestamptz`, `late bool`.

### closes

**daily_closes**: `id`, `user_id` FK, `local_date date`, `note text null` (≤ 280), `mode close_mode_enum`,
`closed_at`, `locks_at timestamptz` (the next day's Isha), `undone_at null`. Unique `(user_id, local_date) where undone_at is null`.

**share_images**: `id`, `close_id` null FK cascade, `week_start date null`, `week_end date null` (a close or a week), `user_id` FK, `format share_format_enum`, `status share_status_enum`,
`attempts smallint default 0`, `png bytea null`, `error text null`, `created_at`. Purged 24 h after creation.

### reviews

**weekly_reviews** (PK `plan_id`): `user_id` FK, `verdict verdict_enum`, `carried_task_ids uuid[]`, `dropped_task_ids uuid[]`,
`completed_at`.

### reminders

**reminder_settings** (PK `user_id`): `enabled bool default false`, `fajr`, `dhuhr`, `asr`, `maghrib`, `isha`
(`bool default true`), `lead_minutes smallint default 15` (check in 0, 5, 10, 15, 30), `muted_until timestamptz null`,
`updated_at`.

**push_subscriptions**: `id`, `user_id` FK, `kind push_kind_enum`, `endpoint text not null unique` (web push endpoint or
Expo push token), `p256dh text null`, `auth text null`, `user_agent text null`, `failed_count smallint default 0`,
`last_success_at null`, `created_at`.

**reminder_deliveries**: `id`, `user_id` FK, `local_date date`, `prayer prayer_enum`, `due_at timestamptz`,
`status delivery_status_enum`, `sent_at null`, `channel text null`, `error text null`, `created_at`.
Unique `(user_id, local_date, prayer)`: the guarantee that a prayer is never reminded twice. Index `(status, due_at)`.

## Modules without tables

`days` (prayer times + blocks per date), `today` (Today aggregate), `insights`, `account` (export, delete) compose other
modules through their domain modules and own no table.
