import type { Block, BlockType, TimerDto, TodayDto } from '@tis3a/contracts'
import { STUDY_ID, WORK_ID } from './areas'
import { sessionDtoFixture } from './sessions'

// Thursday 18 June 2026 in Algiers (UTC+1): summer times, so the Maghrib gap runs 20:11–20:41.
const prayer = (name: TodayDto['prayers'][number]['name'], time: string) => {
  const [h = 0, m = 0] = time.split(':').map(Number)
  const utc = `${String(h - 1).padStart(2, '0')}:${String(m).padStart(2, '0')}`
  return { name, time, at: `2026-06-18T${utc}:00.000Z` }
}

const block = (
  name: Block,
  start: string,
  end: string,
  type: BlockType,
  areaId: string | null = null,
) => {
  const minutes = (time: string) => {
    const [h = 0, m = 0] = time.split(':').map(Number)
    return h * 60 + m
  }
  const durationMinutes = minutes(end) - minutes(start)
  return {
    name,
    start,
    end,
    durationMinutes,
    type,
    exists: durationMinutes > 0,
    areaId,
  }
}

/** `serverNow` defaults to the (faked) clock, as the API answers: a refetch never moves "now" back. */
export const todayFixture = (overrides: Partial<TodayDto> = {}): TodayDto => ({
  date: '2026-06-18',
  serverNow: new Date().toISOString(),
  prayers: [
    prayer('fajr', '04:15'),
    prayer('dhuhr', '13:05'),
    prayer('asr', '16:50'),
    prayer('maghrib', '20:11'),
    prayer('isha', '21:45'),
  ],
  blocks: [
    block('before_fajr', '00:00', '04:15', 'rest'),
    block('after_fajr', '04:45', '12:05', 'focus', WORK_ID),
    block('before_dhuhr', '12:05', '13:05', 'focus', STUDY_ID),
    block('after_dhuhr', '13:35', '15:50', 'focus', WORK_ID),
    block('before_asr', '15:50', '16:50', 'focus'),
    block('after_asr', '17:20', '19:11', 'focus', WORK_ID),
    block('before_maghrib', '19:11', '20:11', 'rest'),
    block('after_maghrib', '20:41', '21:45', 'focus', STUDY_ID),
    block('before_isha', '21:45', '21:45', 'focus'),
    block('after_isha', '22:15', '24:00', 'rest'),
  ],
  now: {
    kind: 'block',
    block: 'after_dhuhr',
    prayer: null,
    nextPrayer: 'asr',
    minutesToNextPrayer: 150,
    habit: null,
  },
  timer: null,
  plan: {
    goalText: 'إطلاق النسخة الأولى من الموقع',
    goalProgress: { done: 1, total: 3 },
    weekMinutes: 660,
    targetMinutes: 1140,
    todayMinutes: 135,
    todayByArea: [
      { areaId: WORK_ID, minutes: 105 },
      { areaId: STUDY_ID, minutes: 30 },
    ],
  },
  sessionsToday: [
    sessionDtoFixture({
      id: 's1',
      date: '2026-06-18',
      startMinute: 8 * 60,
      minutes: 60,
      block: 'after_fajr',
    }),
    sessionDtoFixture({
      id: 's2',
      date: '2026-06-18',
      areaId: STUDY_ID,
      areaName: 'الدراسة',
      startMinute: 12 * 60 + 10,
      minutes: 45,
      block: 'before_dhuhr',
    }),
    sessionDtoFixture({
      id: 's3',
      date: '2026-06-18',
      startMinute: 14 * 60,
      minutes: 30,
      block: 'after_dhuhr',
      taskId: 'goal-task',
      taskTitle: 'كتابة صفحة الهبوط',
    }),
  ],
  recommendation: null,
  habits: [],
  ...overrides,
})

/** A running timer on Work, opened by default; `serverNow` follows the (faked) clock. */
export const timerFixture = (overrides: Partial<TimerDto> = {}): TimerDto => ({
  areaId: WORK_ID,
  subCategoryId: null,
  taskId: null,
  block: 'after_dhuhr',
  startedAt: '2026-06-18T13:00:00.000Z',
  targetMinutes: null,
  pausedAt: null,
  pausedSeconds: 0,
  oneOff: false,
  serverNow: new Date().toISOString(),
  ...overrides,
})
