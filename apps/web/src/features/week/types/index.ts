import type {
  Block,
  HabitWeekState,
  Prayer,
  Swatch,
  TaskState,
} from '@tis3a/contracts'

/** A task as the plan lists it; the shape the task editor takes (tasks feature), plus its derived state. */
export interface WeekTask {
  id: string
  title: string
  /** Empty when the task has none. */
  notes: string
  areaId: string
  subCategoryId: string | null
  thisWeek: boolean
  isGoal: boolean
  done: boolean
  state: TaskState
}

export interface WeekArea {
  id: string
  name: string
  swatch: Swatch
  points: number
  plannedMinutes: number
  loggedMinutes: number
  /** Open on load: the area holds an open goal task. */
  expanded: boolean
  /** Oldest first. */
  tasks: WeekTask[]
}

export interface WeekRebalance {
  /** `YYYY-MM-DD`: the local day it applied from. */
  effectiveDate: string
  /** ISO timestamp. */
  appliedAt: string
  /** Only the areas whose points moved. */
  changes: { areaId: string; name: string; before: number; after: number }[]
}

export interface WeekPlan {
  goal: string
  goalDone: number
  goalTotal: number
  /** The plan's areas in plan order, 0-point ones included. */
  areaIds: string[]
  /** The names of the areas holding the goal tasks, in plan order. */
  goalAreas: string[]
  /** Oldest first. */
  rebalances: WeekRebalance[]
}

/** GET /v1/weeks/get/:weekStart joined with the area list, as the page reads it. */
export interface WeekView {
  /** `YYYY-MM-DD`. */
  weekStart: string
  isCurrent: boolean
  isPast: boolean
  plan: WeekPlan | null
  targetMinutes: number
  loggedMinutes: number
  sessionsCount: number
  activeDays: number
  elapsedDays: number
  areas: WeekArea[]
  /** Every session of the week, for "When you focus". */
  sessions: { block: Block; minutes: number }[]
  /** The days of the week (7, fewer in the short week before a week-start change), for the time log. */
  days: WeekDay[]
  /** The time log's rows, in minutes since local midnight. */
  gridRange: { start: number; end: number }
}

/** A session as the time log draws it; the shape the session dialog (sessions feature) takes. */
export interface WeekSession {
  id: string
  areaId: string
  /** `null` once the area is archived. */
  areaName: string | null
  taskTitle: string | null
  /** `YYYY-MM-DD`. */
  date: string
  /** Minutes since local midnight, `end` excluded. */
  start: number
  end: number
  minutes: number
  block: Block
  /** Absent once the area is archived. */
  swatch?: Swatch
}

export interface WeekDay {
  /** `YYYY-MM-DD`. */
  date: string
  /** Adhans in minutes since local midnight. */
  prayers: { name: Prayer; minute: number }[]
  /** Oldest first. */
  sessions: WeekSession[]
}

/** A focus block of a day, in minutes since local midnight. */
export interface FocusBand {
  block: Block
  start: number
  end: number
}

export interface WeekHabit {
  id: string
  name: string
  swatch: Swatch
  /** Seven days from the week start. */
  days: { date: string; state: HabitWeekState }[]
}

/** What the rebalance sheet (plans feature) needs from the page. */
export interface WeekRebalanceInput {
  weekStart: string
  /** `YYYY-MM-DD` of the week's last day. */
  lastDay: string
  sessionsCount: number
  /** Target minutes not logged yet (0 once reached). */
  minutesLeft: number
  targetMinutes: number
  /** The plan's areas in plan order with their current points. */
  areas: { id: string; name: string; swatch: Swatch; points: number }[]
}
