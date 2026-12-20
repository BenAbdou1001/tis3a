import type { InsightsDto } from '@tis3a/contracts'
import { STUDY_ID, WORK_ID } from './areas'

export const HABIT_ID = 'd1a2b3c4-d5e6-4f70-8a91-b2c3d4e5f601'

export const insightsFixture = (
  overrides: Partial<InsightsDto> = {},
): InsightsDto => ({
  from: '2026-12-14',
  to: '2026-12-20',
  focus: { minutes: 600, sessions: 8, activeDays: 5, averageMinutes: 75 },
  previous: null,
  areas: [
    {
      areaId: WORK_ID,
      name: 'العمل',
      swatch: 'violet',
      plannedMinutes: 420,
      loggedMinutes: 450,
    },
    {
      areaId: STUDY_ID,
      name: 'الدراسة',
      swatch: 'slate',
      plannedMinutes: 300,
      loggedMinutes: 150,
    },
  ],
  periods: [
    { period: 'beforeFajr', minutes: 0, sessions: 0, averageMinutes: 0 },
    { period: 'fajrDhuhr', minutes: 300, sessions: 4, averageMinutes: 75 },
    { period: 'dhuhrAsr', minutes: 120, sessions: 2, averageMinutes: 60 },
    { period: 'asrMaghrib', minutes: 90, sessions: 1, averageMinutes: 90 },
    { period: 'maghribIsha', minutes: 90, sessions: 1, averageMinutes: 90 },
    { period: 'afterIsha', minutes: 0, sessions: 0, averageMinutes: 0 },
  ],
  barUnit: 'day',
  bars: [
    { start: '2026-12-14', minutes: 120 },
    { start: '2026-12-15', minutes: 0 },
    { start: '2026-12-16', minutes: 480 },
  ],
  habits: [
    { habitId: HABIT_ID, daysOnRecord: 7, done: 6, late: 2, ratePct: 86 },
  ],
  observations: [
    {
      key: 'periodShare',
      params: {
        period: 'fajrDhuhr',
        sharePct: 50,
        minutes: 300,
        totalMinutes: 600,
        sessions: 4,
      },
    },
  ],
  ...overrides,
})
