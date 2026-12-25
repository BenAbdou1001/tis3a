import type { CloseDto, ClosePreviewDto } from '@tis3a/contracts'
import type { Close, ClosePreview } from '../types'

/** "14:05" → 845; "24:00" → 1440. */
const toMinute = (time: string): number => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  return hours * 60 + minutes
}

export const toClose = (dto: CloseDto): Close => ({
  id: dto.id,
  date: dto.date,
  note: dto.note,
})

export const toClosePreview = (dto: ClosePreviewDto): ClosePreview => {
  const { streak, tomorrow } = dto
  return {
    date: dto.date,
    sessionCount: dto.sessionCount,
    minutes: dto.minutes,
    sessions: dto.sessions.map(({ areaId, startMinute, minutes }) => ({
      areaId,
      start: startMinute,
      minutes,
    })),
    prayers: dto.prayers.map(({ name, time }) => ({
      name,
      minute: toMinute(time),
    })),
    habits: dto.habits.map(({ id, name, swatch, window, status }) => ({
      id,
      name,
      swatch,
      start: toMinute(window.start),
      end: toMinute(window.end),
      status,
    })),
    tomorrow: tomorrow && {
      block: tomorrow.block,
      start: tomorrow.startMinute,
      areaId: tomorrow.areaId,
      taskTitle: tomorrow.task?.title ?? null,
    },
    // The card prints the streak habit's consistency, which the preview carries on the habit itself.
    streak: streak && {
      habitName: streak.habitName,
      days: streak.days,
      consistency:
        dto.habits.find((habit) => habit.id === streak.habitId)?.streak
          .consistency ?? 0,
    },
    close: dto.close && toClose(dto.close),
  }
}
