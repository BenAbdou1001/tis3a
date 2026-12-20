import type { CloseDto, ClosePreviewDto } from '@tis3a/contracts'
import type { Close, ClosePreview } from '../types'

export const toClose = (dto: CloseDto): Close => ({
  id: dto.id,
  date: dto.date,
  note: dto.note,
  locksAt: Date.parse(dto.locksAt),
})

export const toClosePreview = (dto: ClosePreviewDto): ClosePreview => {
  const { streak, tomorrow } = dto
  return {
    date: dto.date,
    sessionCount: dto.sessionCount,
    minutes: dto.minutes,
    cells: dto.cells,
    unfinishedTasks: dto.unfinishedTasks.map(({ id, title, areaId }) => ({
      id,
      title,
      areaId,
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
