import type { CalcMethod, HighLatRule, Madhab, Prayer, Weekday } from './shared.js'

/** How many minutes a prayer can be moved, earlier or later, to match the user's mosque. */
export const PRAYER_OFFSET_MAX = 30

export const THEMES = ['light', 'dark', 'system'] as const
export type Theme = (typeof THEMES)[number]

/** Settings of the signed-in user. Location fields are all null until onboarding step 2, then all set together. */
export interface MeSettingsDto {
  lat: number | null
  lng: number | null
  city: string | null
  countryCode: string | null
  timezone: string | null
  calcMethod: CalcMethod
  madhab: Madhab
  highLatRule: HighLatRule
  /** Minutes added to each computed time to match the user's mosque; negative is earlier. */
  prayerOffsets: Record<Prayer, number>
  /** Weekdays without focus: every block of them is rest, whatever the block settings say. */
  daysOff: Weekday[]
  /** The week-start day weeks are aligned on now. */
  weekStartDow: Weekday
  /**
   * A week-start change waiting for the planned weeks to end (A1.8 FR-04): weeks start on `dow` from `from`
   * (`YYYY-MM-DD`). The days between the last planned week and `from` form one short week. A new user's first week is
   * short this way too: it runs from the day onboarding ended to the day before `from`. `null` without a change.
   */
  weekStartNext: { dow: Weekday; from: string } | null
  weeklyTargetMinutes: number
  theme: Theme
}

/** The signed-in user. Never carries the password hash or the Google subject. */
export interface MeDto {
  id: string
  email: string
  emailVerified: boolean
  displayName: string
  /** Absolute URL: the uploaded picture, else the one from Google at sign-up. */
  avatarUrl: string | null
  locale: string
  onboarded: boolean
  hasPassword: boolean
  hasGoogle: boolean
  settings: MeSettingsDto
}

/** Body of PATCH /v1/me. Send only what changes; an empty body changes nothing. */
export interface MeUpdateRequest {
  /** 1–80 characters. */
  displayName?: string
  /** A language tag such as `ar`. */
  locale?: string
  theme?: Theme
}

/**
 * Body of PUT /v1/me/avatar; the response is the updated `MeDto`. `image` is a JPEG in base64, at most
 * `AVATAR_MAX_BASE64_LENGTH` characters (422 `users.avatarInvalid` when it is not a JPEG). DELETE /v1/me/avatar removes
 * the picture.
 */
export interface MeAvatarUpdateRequest {
  image: string
}

/** About 67 KB of JPEG: a 256 px square fits, and the body stays under the API's 100 KB JSON limit. */
export const AVATAR_MAX_BASE64_LENGTH = 90_000

/** Where a user is. All five fields are sent together. */
export interface MeLocationInput {
  /** −90…90, rounded to 5 decimals. */
  lat: number
  /** −180…180, rounded to 5 decimals. */
  lng: number
  city: string
  /** ISO 3166-1 alpha-2, upper case. */
  countryCode: string
  /** IANA zone, e.g. `Africa/Algiers`. */
  timezone: string
}

/** Body of PUT /v1/me/settings. Send only what changes; an empty body changes nothing. */
export interface MeSettingsUpdateRequest {
  location?: MeLocationInput
  calcMethod?: CalcMethod
  madhab?: Madhab
  highLatRule?: HighLatRule
  /** All five prayers together, whole minutes from −`PRAYER_OFFSET_MAX` to `PRAYER_OFFSET_MAX`. */
  prayerOffsets?: Record<Prayer, number>
  /** The whole list, each day once, at most six. It applies to every day, like a block change. */
  daysOff?: Weekday[]
  /** Applies at once while no week from today on is planned; else it waits (see `MeSettingsDto.weekStartNext`). */
  weekStartDow?: Weekday
  /** 60–4200 minutes, in steps of 30. */
  weeklyTargetMinutes?: number
  theme?: Theme
}

/** Queries a client reloads after a settings change. */
export type MeRefetchKey = 'today' | 'days'

/** The user after PUT /v1/me/settings. `refetch` is empty when no prayer time or block changed. */
export interface MeSettingsUpdateResponse extends MeDto {
  refetch: MeRefetchKey[]
}
