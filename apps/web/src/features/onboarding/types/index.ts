import type { Prayer } from '@tis3a/contracts'

/** A city the user can pick: what the API found, ready to save and to preview. */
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

export interface PrayerRow {
  prayer: Prayer
  /** `HH:MM`, local to the place. */
  time: string
}

/** Today's five times at a place, with the name of the method that produced them. */
export interface PrayerPreview {
  methodLabel: string
  rows: PrayerRow[]
}

export interface Coordinates {
  lat: number
  lng: number
}

export type Step = 'intro' | 'place'
