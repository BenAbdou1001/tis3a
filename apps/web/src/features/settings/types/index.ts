import type {
  Block,
  BlockType,
  CalcMethod,
  HighLatRule,
  Madhab,
  Prayer,
  Theme,
  Weekday,
} from '@tis3a/contracts'

/** The signed-in user as the Settings page edits them. */
export interface SettingsView {
  name: string
  email: string
  /** The uploaded picture or the one from Google, `null` without one. */
  avatarUrl: string | null
  emailVerified: boolean
  hasPassword: boolean
  hasGoogle: boolean
  /** `null` until the user has chosen a city. */
  city: string | null
  lat: number | null
  /** IANA zone; today's date and times are read in it. */
  timezone: string | null
  calcMethod: CalcMethod
  madhab: Madhab
  highLatRule: HighLatRule
  /** Minutes each prayer is moved by to match the user's mosque. */
  prayerOffsets: Record<Prayer, number>
  /** Weekdays without focus. */
  daysOff: Weekday[]
  /** The chosen first day of the week: a waiting change's day while it waits. */
  weekStartDow: Weekday
  /** `YYYY-MM-DD` the waiting change applies from (A1.8 FR-04), `null` without one. */
  weekStartFrom: string | null
  weeklyTargetMinutes: number
  theme: Theme
}

/** A city the user can pick: what the API found, ready to save. */
export interface Place {
  /** Unique among results; `lat,lng`. */
  key: string
  /** "City، Country". */
  label: string
  city: string
  countryCode: string
  lat: number
  lng: number
  timezone: string
}

/** One of the ten blocks of today with the type the user keeps it for. */
export interface BlockRow {
  block: Block
  /** `HH:MM`; empty when the block does not exist today. */
  start: string
  end: string
  exists: boolean
  type: BlockType
}
