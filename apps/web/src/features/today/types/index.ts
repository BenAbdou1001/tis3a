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
  /** How the user divided it today, else `null`: it goes before `type` and `areaId`. */
  division: DayDivision | null
}

/** One part of a divided block: work on an area, or rest (`areaId: null`). */
export interface DayPart {
  areaId: string | null
  minutes: number
}

/** The parts follow each other from `start` (minutes since local midnight); the time after the last one is open. */
export interface DayDivision {
  start: number
  parts: DayPart[]
}

export interface TodayPrayer {
  name: Prayer
  /** Minutes since local midnight. */
  minute: number
}

/** Work done in a block, as a panel lists it. */
export interface TodayWork {
  id: string
  areaId: string
  /** `null` once the area is archived. */
  areaName: string | null
  taskTitle: string | null
  /** Minutes since local midnight. */
  start: number
  minutes: number
}

export interface TodaySession extends TodayWork {
  taskId: string | null
  block: Block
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
  /** Whether this week is planned. */
  hasPlan: boolean
  timer: TodayTimer | null
  /** The areas the plan offers for now, best first; empty outside a focus block or without a plan. */
  suggestedAreaIds: string[]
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

/** A task as the timer card reads it. */
export interface TodayTask {
  id: string
  title: string
  areaId: string
  done: boolean
}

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
