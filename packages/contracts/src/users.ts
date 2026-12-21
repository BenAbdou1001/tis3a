import type { CalcMethod, HighLatRule, Madhab, Weekday } from './shared.js'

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
  /** The week-start day weeks are aligned on now. */
  weekStartDow: Weekday
  /**
   * A week-start change waiting for the planned weeks to end (A1.8 FR-04): weeks start on `dow` from `from`
   * (`YYYY-MM-DD`). The days between the last planned week and `from` form one short week. `null` without a change.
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
