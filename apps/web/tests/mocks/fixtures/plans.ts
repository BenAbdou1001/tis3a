import type { DayBlockDto, DayDto, PlanDto } from '@tis3a/contracts'
import { STUDY_ID, WORK_ID } from './areas'

const block = (
  name: DayBlockDto['name'],
  start: string,
  end: string,
  durationMinutes: number,
  type: DayBlockDto['type'],
  exists = true,
): DayBlockDto => ({ name, start, end, durationMinutes, type, exists })

/** A day with three focus blocks (90, 120 and 60 minutes), rest blocks and one dropped focus block. */
export const dayFixture = (date: string): DayDto => ({
  date,
  timezone: 'Africa/Algiers',
  prayers: [],
  blocks: [
    block('before_fajr', '00:00', '05:30', 330, 'rest'),
    block('after_fajr', '06:30', '08:00', 90, 'focus'),
    block('before_dhuhr', '08:00', '10:00', 120, 'focus'),
    block('after_dhuhr', '13:00', '13:00', 0, 'focus', false),
    block('after_asr', '15:30', '17:00', 90, 'rest'),
    block('after_maghrib', '18:00', '19:00', 60, 'focus'),
  ],
  adjusted: false,
})

export const weekFixture = (weekStart: string): DayDto[] =>
  Array.from({ length: 7 }, (_, index) =>
    dayFixture(
      new Date(Date.parse(weekStart) + index * 86_400_000)
        .toISOString()
        .slice(0, 10),
    ),
  )

export const planFixture = (overrides: Partial<PlanDto> = {}): PlanDto => ({
  weekStart: '2026-12-14',
  goalText: 'إطلاق النسخة الأولى من الموقع',
  goalTasks: [],
  points: [
    { areaId: WORK_ID, points: 6, plannedMinutes: 750 },
    { areaId: STUDY_ID, points: 3, plannedMinutes: 390 },
  ],
  scheduleMode: 'own',
  status: 'active',
  rebalances: [],
  ...overrides,
})
