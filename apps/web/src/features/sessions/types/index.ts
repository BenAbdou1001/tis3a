import type { TimerClock } from '@/shared/lib/timer'
import type { Block, Prayer, Swatch } from '@tis3a/contracts'

/** Minutes since local midnight, `end` excluded. */
export interface Span {
  start: number
  end: number
}

/** An area to log work in. */
export interface LogArea {
  id: string
  name: string
  swatch: Swatch
}

/** An open task the log form offers under its area. */
export interface LogTask {
  id: string
  title: string
  areaId: string
  thisWeek: boolean
  isGoal: boolean
}

/** A logged session as the dialogs show it. */
export interface Session extends Span {
  id: string
  areaId: string
  /** `null` once the area is archived. */
  areaName: string | null
  taskTitle: string | null
  /** Local `YYYY-MM-DD`. */
  date: string
  minutes: number
  /** The block it is filed under. */
  block: Block
}

/** The week the log form works in, at the user's place. */
export interface LogWeek {
  /** Local `YYYY-MM-DD` of today and of the first and last day of the week (fewer than 7 days in the short week). */
  today: string
  weekStart: string
  weekEnd: string
  /** Minutes since local midnight now. */
  now: number
}

export interface LogFormValues {
  areaId: string
  /** Empty for "no task". */
  taskId: string
  date: string
  /** The preset picked, or `null` for custom start–end. */
  preset: number | null
  /** Typed times, parsed by `parseClockInput`. */
  start: string
  end: string
}

/** A block of today the log dialog was opened from; its planned area is picked first. */
export interface LogBlock extends Span {
  areaId?: string | null
}

/** The blocks and adhans of a day, in minutes since local midnight: where a log lands. */
export interface LogDay {
  blocks: ({ name: Block } & Span)[]
  prayers: { name: Prayer; minute: number }[]
}

/** The running timer as the top bar reads it. */
export interface Timer extends TimerClock {
  areaId: string
}
