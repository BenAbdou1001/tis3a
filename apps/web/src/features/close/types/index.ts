import type { Block, HabitStatus, Swatch } from '@tis3a/contracts'

/** A habit of today as Today passes it; the same shape the habits feature's check reads. */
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

/** What the evening review reads from Today, from Maghrib on. */
export interface CloseDay {
  /** Local `YYYY-MM-DD`. */
  date: string
  /** The close opens at Isha (ClosePreviewDto). */
  afterIsha: boolean
  /** Today's sessions in minutes since local midnight: the share card's ring. */
  sessions: { start: number; minutes: number }[]
  /** Minutes since local midnight of today's prayers: the ring's ticks. */
  prayers: number[]
  habits: CloseHabit[]
  areas: CloseArea[]
  /** Open tasks with a session today. */
  openTasks: number
  /** Now in ms on the server clock: the Undo deadline is a server instant. */
  now: number
}

/** A closed day; `locksAt` (the next Fajr) in ms. */
export interface Close {
  id: string
  date: string
  note: string | null
  locksAt: number
}

/** GET /v1/closes/preview/:date as the close dialog reads it. */
export interface ClosePreview {
  date: string
  sessionCount: number
  minutes: number
  /** 48 cells of 30 minutes from local midnight: the area filling each, else `null`. */
  cells: (string | null)[]
  unfinishedTasks: { id: string; title: string; areaId: string }[]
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
