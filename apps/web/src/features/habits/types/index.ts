import type {
  Block,
  HabitHistoryDayDto,
  HabitMinutes,
  HabitStatus,
  HabitStreakDto,
  HabitWeekState,
  Swatch,
} from '@tis3a/contracts'

/** A habit as a row shows it today (Today passes the same shape); minutes since local midnight, `end` excluded. */
export interface HabitRow {
  id: string
  name: string
  swatch: Swatch
  start: number
  end: number
  status: HabitStatus
}

/** A habit with what the editor changes (block, length) and what its progress shows (streak, this week, slipping). */
export interface Habit extends HabitRow {
  block: Block
  minutes: HabitMinutes
  streak: HabitStreakDto
  /** This week's seven days from the user's week start. */
  week: { date: string; state: HabitWeekState }[]
  slipping: boolean
}

/** One day of the last 365, oldest first, as GET /v1/habits/history/:id gives it. */
export type HabitHistoryDay = HabitHistoryDayDto

/** A block of today for the editor's select; `null` times when the block does not exist today. */
export interface HabitBlock {
  name: Block
  start: number | null
  end: number | null
}

export interface HabitFormValues {
  name: string
  swatch: Swatch
  block: Block
  minutes: HabitMinutes
}
