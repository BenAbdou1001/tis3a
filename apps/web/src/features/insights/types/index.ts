import type {
  InsightsDto,
  InsightsHabitDto,
  InsightsObservationDto,
  Swatch,
} from '@tis3a/contracts'

export const INSIGHTS_PERIODS = ['week', 'lastWeek', '30d', 'custom'] as const
export type InsightsPeriod = (typeof INSIGHTS_PERIODS)[number]

/** The page's URL state: `/insights?period=&from=&to=` (`from`/`to` only for `custom`). */
export interface InsightsSearch {
  period?: InsightsPeriod
  from?: string
  to?: string
}

/** A `YYYY-MM-DD` range, both days included. */
export interface InsightsRange {
  from: string
  to: string
}

export interface Named {
  name: string
  swatch: Swatch
}

/** The API figures joined with area and habit names. */
export interface Insights extends Omit<InsightsDto, 'areas' | 'habits'> {
  areas: (InsightsDto['areas'][number] & Named)[]
  habits: (InsightsHabitDto & Named)[]
  /** Observation sentences, in the API's priority order. */
  sentences: string[]
}

export type { InsightsObservationDto }
