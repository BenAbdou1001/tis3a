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
  weekStartDow: Weekday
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
