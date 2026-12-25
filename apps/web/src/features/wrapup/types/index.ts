import type { Prayer, Swatch } from '@tis3a/contracts'

/** The steps of the review. The guide of a first one takes them one at a time; later the first three are one page. */
export type WrapUpStep = 'sum' | 'goal' | 'tasks' | 'next'

/** The week the wrap-up closes and whose it is; `done` once this week is already wrapped up. */
export interface WrapUpWeek {
  weekStart: string
  /** The week the wrap-up plans: the next plannable one (A1.8 FR-04: after the short week of a week-start change). */
  nextWeekStart: string
  nextWeekEnd: string
  userId: string
  /** Last week, closed after it ended. */
  late: boolean
  done: boolean
}

interface NamedArea {
  id: string
  name: string
  swatch: Swatch
}

/** One area of the recap: its hours against the plan; no points: outside it. */
export interface RecapArea extends NamedArea {
  points: number
  plannedMinutes: number
  loggedMinutes: number
}

export interface RecapDay {
  date: string
  /** The line written when it was closed. */
  note: string | null
  areas: (NamedArea & { minutes: number })[]
  minutes: number
}

/** An open this-week task, offered to carry over. */
export interface CarryTask {
  id: string
  title: string
  area: NamedArea
}

/** What the week came to, and what is still open in it. */
export interface Recap {
  weekStart: string
  goal: { text: string; done: number; total: number }
  /** In plan order, then those outside the plan. */
  areas: RecapArea[]
  days: RecapDay[]
  plannedMinutes: number
  loggedMinutes: number
  best: { prayer: Prayer; minutes: number } | null
  habit: { name: string; done: number; total: number } | null
  tasks: CarryTask[]
}

/** The ring of the plan as it stood when the week was sent, for the share image to take over from. */
export interface LastRing {
  node: HTMLElement
  box: DOMRect
}
