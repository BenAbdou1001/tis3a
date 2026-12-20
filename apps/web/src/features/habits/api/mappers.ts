import type { HabitDto, TodayDto } from '@tis3a/contracts'
import type { Habit, HabitBlock } from '../types'

/** "14:05" → 845; "24:00" → 1440. */
const toMinute = (time: string): number => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  return hours * 60 + minutes
}

export const toHabit = (dto: HabitDto): Habit => ({
  id: dto.id,
  name: dto.name,
  swatch: dto.swatch,
  block: dto.block,
  minutes: dto.minutes,
  start: toMinute(dto.window.start),
  end: toMinute(dto.window.end),
  status: dto.status,
  streak: dto.streak,
  week: dto.week,
  slipping: dto.slipping,
})

export const toHabitBlocks = (dto: TodayDto): HabitBlock[] =>
  dto.blocks.map((b) => ({
    name: b.name,
    start: b.exists ? toMinute(b.start) : null,
    end: b.exists ? toMinute(b.end) : null,
  }))

/**
 * What a check does to a habit at once, before the server answers: done in or before its window, late after it
 * (as the API records it). An undo waits for the server, which alone knows the status it returns to.
 */
export const checkedNow = (dto: HabitDto): HabitDto => ({
  ...dto,
  status: dto.status === 'missed' ? 'late' : 'done',
})
