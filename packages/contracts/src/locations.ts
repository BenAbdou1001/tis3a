import type { CalcMethod, Prayer } from './shared.js'

/** A city candidate from GET /v1/locations/search or /reverse. */
export interface LocationPlaceDto {
  displayName: string
  city: string
  country: string
  /** ISO 3166-1 alpha-2, upper case. */
  countryCode: string
  lat: number
  lng: number
  /** IANA zone of the coordinates. */
  timezone: string
}

/** Today's five prayers at a candidate location, from GET /v1/locations/preview. */
export interface LocationPreviewDto {
  method: CalcMethod
  /** Display name of the method, e.g. `Muslim World League`. */
  methodLabel: string
  /** Local times `HH:MM` of today in the location's zone. */
  times: Record<Prayer, string>
}
