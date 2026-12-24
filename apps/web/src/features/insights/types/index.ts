import type {
  InsightsDayDto,
  InsightsDaySessionDto,
  InsightsDto,
  Swatch,
} from '@tis3a/contracts'

/** The last 30 days, three or twelve months (from the first of a month), or two dates. */
export const INSIGHTS_PERIODS = ['month', '3m', 'year', 'custom'] as const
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
  id: string
  name: string
  swatch: Swatch
}

export interface InsightsDay extends Omit<
  InsightsDayDto,
  'sessions' | 'habitIds'
> {
  sessions: (Omit<InsightsDaySessionDto, 'areaId'> & { area: Named })[]
  habits: Named[]
}

/** The API figures with the names of areas and habits joined in. */
export interface Insights extends Omit<InsightsDto, 'days' | 'observations'> {
  days: InsightsDay[]
  /** Days on record in the period, today included. */
  dayCount: number
  /** The whole record is a week or less. */
  isFirstWeek: boolean
}

export type InsightsCardId = 'total' | 'area' | 'time' | 'day' | 'goal'

/** What a card says: its short figure on the row of cards, the same figure and a sentence once open. */
export interface InsightsCard {
  id: InsightsCardId
  title: string
  figure: string
  sentence: string
  /** Background and text colour, shared by the card and its tile. */
  surface: string
}
