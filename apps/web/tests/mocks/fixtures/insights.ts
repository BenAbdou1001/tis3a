import type {
  InsightsAreaDto,
  InsightsDto,
  InsightsPeriodDto,
} from '@tis3a/contracts'
import { STUDY_ID, WORK_ID } from './areas'

export const HABIT_ID = 'd1a2b3c4-d5e6-4f70-8a91-b2c3d4e5f601'

const WEEKS = ['2026-11-21', '2026-11-23', '2026-11-30', '2026-12-07']

const area = (
  dto: Partial<InsightsAreaDto> &
    Pick<InsightsAreaDto, 'areaId' | 'name' | 'swatch' | 'minutes'>,
): InsightsAreaDto => ({
  plannedMinutes: 420,
  loggedMinutes: dto.minutes,
  previousMinutes: null,
  bars: WEEKS.map((start, index) => ({
    start,
    minutes: index === 2 ? dto.minutes : 0,
  })),
  tasks: [],
  days: [],
  topPeriod: 'fajrDhuhr',
  topWeekday: 1,
  ...dto,
})

const period = (
  name: InsightsPeriodDto['period'],
  minutes: number,
  sessions: number,
): InsightsPeriodDto => ({
  period: name,
  minutes,
  sessions,
  averageMinutes: sessions > 0 ? minutes / sessions : 0,
  topAreaId: minutes > 0 ? WORK_ID : null,
  topWeekday: minutes > 0 ? 1 : null,
})

/** The 30 days to Sunday 20 December 2026: 10 hours over two areas, a best day with a note, and an achieved goal. */
export const insightsFixture = (
  overrides: Partial<InsightsDto> = {},
): InsightsDto => ({
  from: '2026-11-21',
  to: '2026-12-20',
  recordFrom: '2026-11-21',
  focus: {
    minutes: 600,
    sessions: 8,
    activeDays: 5,
    averageMinutes: 75,
    longestMinutes: 120,
  },
  previous: null,
  areas: [
    area({
      areaId: WORK_ID,
      name: 'العمل',
      swatch: 'violet',
      minutes: 450,
      tasks: [
        { taskId: 't1', title: 'عرض العميل', done: true, minutes: 240 },
        { taskId: 't2', title: 'التقرير الشهري', done: false, minutes: 60 },
      ],
    }),
    area({
      areaId: STUDY_ID,
      name: 'الدراسة',
      swatch: 'slate',
      minutes: 150,
      plannedMinutes: 0,
      days: [{ date: '2026-12-10', minutes: 90, period: 'asrMaghrib' }],
    }),
  ],
  periods: [
    period('beforeFajr', 0, 0),
    period('fajrDhuhr', 300, 4),
    period('dhuhrAsr', 120, 2),
    period('asrMaghrib', 90, 1),
    period('maghribIsha', 90, 1),
    period('afterIsha', 0, 0),
  ],
  areaBarUnit: 'week',
  days: [
    {
      date: '2026-12-08',
      minutes: 300,
      sessions: [
        { areaId: WORK_ID, period: 'fajrDhuhr', minutes: 210 },
        { areaId: STUDY_ID, period: 'asrMaghrib', minutes: 90 },
      ],
      note: 'يوم طويل.',
      tasks: ['عرض العميل'],
      habitIds: [HABIT_ID],
    },
    {
      date: '2026-12-10',
      minutes: 180,
      sessions: [{ areaId: WORK_ID, period: 'fajrDhuhr', minutes: 180 }],
      note: null,
      tasks: [],
      habitIds: [],
    },
  ],
  goals: [
    {
      weekStart: '2026-12-07',
      weekEnd: '2026-12-13',
      goalText: 'إطلاق الموقع',
      verdict: 'achieved',
      tasks: ['صفحة الهبوط', 'ربط الدومين'],
    },
    {
      weekStart: '2026-11-30',
      weekEnd: '2026-12-06',
      goalText: 'مراجعة ثلاثة فصول',
      verdict: 'partly',
      tasks: [],
    },
  ],
  habits: [{ habitId: HABIT_ID, daysOnRecord: 7, done: 6, late: 2 }],
  observations: [],
  ...overrides,
})
