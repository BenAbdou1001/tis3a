import type { Block, BlockType, Prayer } from './shared.js'

/** One prayer of a day: `time` is the local `HH:MM`, `at` the UTC instant. */
export interface DayPrayerDto {
  name: Prayer
  time: string
  at: string
}

/** One block of a day in local `HH:MM`; the last one ends at `24:00`. A dropped block has `exists: false` and zero length. */
export interface DayBlockDto {
  name: Block
  start: string
  end: string
  durationMinutes: number
  type: BlockType
  exists: boolean
}

/** Response of GET /v1/days/get/:date (and each item of /v1/days/range). `adjusted`: the high-latitude rule fell back. */
export interface DayDto {
  date: string
  timezone: string
  prayers: DayPrayerDto[]
  blocks: DayBlockDto[]
  adjusted: boolean
}
