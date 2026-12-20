import type {
  Block,
  BlockType,
  HabitMinutes,
  HabitStatus,
  Prayer,
  Swatch,
  TimerTargetMinutes,
} from '@tis3a/contracts'

/** A block of today that exists, in minutes since local midnight (`end` excluded). */
export interface TodayBlock {
  name: Block
  start: number
  end: number
  type: BlockType
  /** The area the plan gives it (arrange mode), else `null`. */
  areaId: string | null
}

export interface TodayPrayer {
  name: Prayer
  /** Minutes since local midnight. */
  minute: number
}

export interface TodaySession {
  id: string
  areaId: string
  /** `null` once the area is archived. */
  areaName: string | null
  taskId: string | null
  taskTitle: string | null
  /** Minutes since local midnight. */
  start: number
  minutes: number
  block: Block
}

export interface TodayPlan {
  goal: string
  goalDone: number
  goalTotal: number
  weekMinutes: number
  targetMinutes: number
  todayMinutes: number
  /** Most first. */
  todayByArea: { areaId: string; minutes: number }[]
}

/** GET /v1/today as the page reads it. */
export interface TodayView {
  /** Local `YYYY-MM-DD`. */
  date: string
  /** The local minute (fractional) when the server answered: "now" moves on from it with the device clock. */
  serverMinute: number
  /** The server clock when it answered, in ms. */
  serverNow: number
  prayers: TodayPrayer[]
  blocks: TodayBlock[]
  /** Oldest first. */
  sessions: TodaySession[]
  plan: TodayPlan | null
  timer: TodayTimer | null
  recommendation: TodayRecommendation | null
  /** The active habits, by position. */
  habits: TodayHabit[]
}

/** A habit of today; its window in minutes since local midnight (`end` excluded), in `block` (the one used today). */
export interface TodayHabit {
  id: string
  name: string
  swatch: Swatch
  block: Block
  minutes: HabitMinutes
  start: number
  end: number
  status: HabitStatus
}

/** The running timer; instants in ms. Elapsed = (`pausedAt` ?? server now) − `startedAt` − `pausedSeconds`. */
export interface TodayTimer {
  areaId: string
  taskId: string | null
  block: Block
  startedAt: number
  /** `null` = open (counts up). */
  targetMinutes: TimerTargetMinutes | null
  pausedAt: number | null
  pausedSeconds: number
  oneOff: boolean
  /** The server clock when this timer was answered. */
  serverNow: number
}

/** A task as the focus panel and the task editor (tasks feature, same shape) read it. */
export interface TodayTask {
  id: string
  title: string
  /** Empty when the task has none. */
  notes: string
  areaId: string
  subCategoryId: string | null
  thisWeek: boolean
  isGoal: boolean
  done: boolean
}

/** What to work on now: arrange gives the block's area and task, own offers the areas with points. */
export type TodayRecommendation =
  | { mode: 'arrange'; areaId: string; task: TodayTask | null; points: number }
  | { mode: 'own'; areas: { areaId: string; minutesLeft: number }[] }

export interface TodayArea {
  id: string
  name: string
  swatch: Swatch
}

/** Where "now" falls: in a block, in the gap after an adhan, or neither. */
export type TodayNow =
  | { kind: 'block'; block: TodayBlock }
  | { kind: 'prayer'; prayer: TodayPrayer; nextBlock: TodayBlock | null }
  | { kind: 'night' }

/** One row of the agenda, in time order. */
export type AgendaRow =
  | { kind: 'block'; block: TodayBlock; sessions: TodaySession[] }
  | { kind: 'prayer'; prayer: TodayPrayer }

export interface Agenda {
  /** Blocks already over (and the prayers between them), shown as one expandable row. */
  past: AgendaRow[]
  pastSessions: number
  pastMinutes: number
  ahead: AgendaRow[]
}

/** The slot the log dialog opens from: a started block of today. */
export interface TodayLogBlock {
  start: number
  end: number
  areaId: string | null
}

/** What the evening review (close feature) reads of today, from Maghrib on; minutes since local midnight. */
export interface TodayEvening {
  date: string
  /** The close opens at Isha. */
  afterIsha: boolean
  sessions: { start: number; minutes: number }[]
  prayers: number[]
  habits: TodayHabit[]
  areas: TodayArea[]
  /** Open tasks with a session today. */
  openTasks: number
  /** Now in ms on the server clock, moved on by the device clock since the answer. */
  now: number
}
