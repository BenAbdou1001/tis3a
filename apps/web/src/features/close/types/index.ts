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
  /** The longest current habit streak; `consistency` 0…1, as the share card prints it. */
  streak: { habitName: string; days: number; consistency: number } | null
  close: Close | null
}

/** The figures of the share card, formatted as the server's image prints them. */
export interface CardFigures {
  /** `h:mm`. */
  hours: string
  sessions: number
  streak: { days: number; habitName: string; percent: number } | null
  /** Only a note short enough for the card. */
  note: string | null
}

/** A rendered card: the signed link and the PNG itself (for the share sheet and the download). */
export interface ShareImage {
  url: string
  expiresAt: number
  file: File
}
