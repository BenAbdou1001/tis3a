import type { Block, HabitMinutes, HabitStatus, Swatch } from '@tis3a/contracts'

/** A habit as a row shows it today (Today passes the same shape); minutes since local midnight, `end` excluded. */
export interface HabitRow {
  id: string
  name: string
  swatch: Swatch
  start: number
  end: number
  status: HabitStatus
}

/** A habit with what the editor changes: the block it is set to and its length. */
export interface Habit extends HabitRow {
  block: Block
  minutes: HabitMinutes
}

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
