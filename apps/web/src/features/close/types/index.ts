import type { Block, HabitStatus, Prayer, Swatch } from '@tis3a/contracts'

/** A habit on its day; the same shape the habits feature's check reads. */
export interface CloseHabit {
  id: string
  name: string
  swatch: Swatch
  /** Minutes since local midnight, `end` excluded. */
  start: number
  end: number
  status: HabitStatus
}

export interface CloseArea {
  id: string
  name: string
  swatch: Swatch
}

/** What the evening review reads from Today. */
export interface CloseDay {
  /** Local `YYYY-MM-DD`. */
  date: string
  /** The review of today opens at Maghrib, its close at Isha. */
  afterMaghrib: boolean
  afterIsha: boolean
  sessions: { minutes: number }[]
  habits: CloseHabit[]
  areas: CloseArea[]
  /** Open tasks with a session today. */
  openTasks: number
}

/** What the first morning reads from Today. */
export interface MorningDay {
  /** Local `YYYY-MM-DD`. */
  date: string
  /** The user's name. */
  name: string
  minute: number
  prayers: { name: Prayer; minute: number }[]
  /** The work ahead, each piece in its block. */
  plan: { block: Block; areaId: string; start: number; minutes: number }[]
  areas: CloseArea[]
  /** The first week begins today; back after days away; else a day like the others. */
  kind: 'week' | 'back' | 'day'
  /** Of the week, today included. */
  daysLeft: number
}

/** A closed day. */
export interface Close {
  id: string
  date: string
  note: string | null
}

/** GET /v1/closes/preview/:date as the closing sky reads it. */
export interface ClosePreview {
  date: string
  sessionCount: number
  minutes: number
  /** Oldest first; minutes since local midnight, as the prayers. */
  sessions: { areaId: string; start: number; minutes: number }[]
  /** Fajr to Isha. */
  prayers: { name: Prayer; minute: number }[]
  habits: CloseHabit[]
  tomorrow: {
    block: Block
    start: number
    areaId: string | null
    taskTitle: string | null
  } | null
  close: Close | null
}
