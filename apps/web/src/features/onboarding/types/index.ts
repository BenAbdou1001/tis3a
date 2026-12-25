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
