import type { DayDto, SessionDto } from '@tis3a/contracts'
import { WORK_ID } from './areas'

export const sessionDtoFixture = (
  overrides: Partial<SessionDto> = {},
): SessionDto => ({
  id: '3f1d2c4b-5a69-4e70-8b91-a2c3d4e5f607',
  areaId: WORK_ID,
  areaName: 'العمل',
  subCategoryId: null,
  subCategoryName: null,
  taskId: null,
  taskTitle: null,
  date: '2026-12-18',
  startMinute: 13 * 60,
  minutes: 30,
  startedAt: '2026-12-18T12:00:00.000Z',
  block: 'after_dhuhr',
  source: 'manual',
  ...overrides,
})

/** Friday 18 December 2026 in Algiers, trimmed to the blocks around the afternoon. */
export const dayFixture = (overrides: Partial<DayDto> = {}): DayDto => ({
  date: '2026-12-18',
  timezone: 'Africa/Algiers',
  prayers: [
    { name: 'dhuhr', time: '12:20', at: '2026-12-18T11:20:00.000Z' },
    { name: 'asr', time: '14:40', at: '2026-12-18T13:40:00.000Z' },
  ],
  blocks: [
    {
      name: 'after_dhuhr',
      start: '12:50',
      end: '14:40',
      durationMinutes: 110,
      type: 'focus',
      exists: true,
    },
    {
      name: 'after_asr',
      start: '15:10',
      end: '17:00',
      durationMinutes: 110,
      type: 'focus',
      exists: true,
    },
  ],
  adjusted: false,
  ...overrides,
})
