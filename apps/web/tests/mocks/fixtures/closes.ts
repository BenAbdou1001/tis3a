import type { CloseDto, ClosePreviewDto } from '@tis3a/contracts'
import { STUDY_ID, WORK_ID } from './areas'
import { taskFixture } from './tasks'
import { habitFixture } from './weeks'

export const CLOSE_ID = 'e1a2b3c4-d5e6-4f70-8a91-b2c3d4e5f601'

/** Closed on 18 June 2026 at 22:00 Algiers; locks at the next Isha (19 June, 21:45). */
export const closeFixture = (overrides: Partial<CloseDto> = {}): CloseDto => ({
  id: CLOSE_ID,
  date: '2026-06-18',
  mode: 'quiet',
  note: null,
  closedAt: '2026-06-18T21:00:00.000Z',
  locksAt: '2026-06-19T20:45:00.000Z',
  ...overrides,
})

/** 3 sessions (2 h 15 min): Work 08:00–09:00 and 14:00–14:30, Study 12:10–12:55; "القرآن" leads with 12 days. */
export const closePreviewFixture = (
  overrides: Partial<ClosePreviewDto> = {},
): ClosePreviewDto => {
  return {
    date: '2026-06-18',
    sessionCount: 3,
    minutes: 135,
    habits: [
      habitFixture({
        id: 'quran',
        name: 'القرآن',
        status: 'done',
        streak: {
          current: 12,
          best: 20,
          restDayUsedThisWeek: false,
          consistency: 0.857,
        },
      }),
    ],
    unfinishedTasks: [taskFixture()],
    prayers: [
      { name: 'fajr', time: '04:15', at: '2026-06-18T03:15:00.000Z' },
      { name: 'dhuhr', time: '13:05', at: '2026-06-18T12:05:00.000Z' },
      { name: 'asr', time: '16:50', at: '2026-06-18T15:50:00.000Z' },
      { name: 'maghrib', time: '20:11', at: '2026-06-18T19:11:00.000Z' },
      { name: 'isha', time: '21:45', at: '2026-06-18T20:45:00.000Z' },
    ],
    sessions: [
      { areaId: WORK_ID, startMinute: 480, minutes: 60 },
      { areaId: STUDY_ID, startMinute: 730, minutes: 45 },
      { areaId: WORK_ID, startMinute: 840, minutes: 30 },
    ],
    tomorrow: {
      block: 'after_fajr',
      startMinute: 4 * 60 + 45,
      areaId: WORK_ID,
      task: taskFixture({ title: 'مراجعة العقد' }),
    },
    streak: { habitId: 'quran', habitName: 'القرآن', days: 12 },
    close: null,
    ...overrides,
  }
}
