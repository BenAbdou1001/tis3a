import type { Swatch } from '@tis3a/contracts'

export type WrapUpStep = 'recap' | 'carry' | 'next'

/** The week the wrap-up closes and whose it is; `done` once this week is already wrapped up. */
export interface WrapUpWeek {
  weekStart: string
  /** The week the wrap-up plans: the next plannable one (A1.8 FR-04: after the short week of a week-start change). */
  nextWeekStart: string
  userId: string
  done: boolean
}

/** One area of the recap: hours against the plan and the priority gap, in whole percentages. */
export interface RecapArea {
  id: string
  name: string
  swatch: Swatch
  plannedMinutes: number
  loggedMinutes: number
  plannedPct: number
  actualPct: number
}

/** An area's open this-week tasks, offered to carry over. */
export interface CarryGroup {
  areaId: string
  name: string
  swatch: Swatch
  tasks: { id: string; title: string }[]
}

/** The wrap-up's first two steps. */
export interface Recap {
  weekStart: string
  goal: { text: string; done: number; total: number }
  /** Largest gap first. */
  areas: RecapArea[]
  carryOver: CarryGroup[]
}
