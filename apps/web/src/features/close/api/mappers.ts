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
  const { tomorrow } = dto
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
    close: dto.close && toClose(dto.close),
  }
}
