import type {
  HabitDto,
  TodayBlockDto,
  WeekAreaDto,
  WeekDto,
  WeekRecapDto,
} from '@tis3a/contracts'
import { STUDY_ID, WORK_ID } from './areas'
import { planFixture } from './plans'
import { sessionDtoFixture } from './sessions'
import { taskFixture } from './tasks'

export const GOAL_TASK_ID = 'c1a2b3c4-d5e6-4f70-8a91-b2c3d4e5f601'
export const PARKED_TASK_ID = 'c1a2b3c4-d5e6-4f70-8a91-b2c3d4e5f602'

const days = (weekStart: string) =>
  Array.from({ length: 7 }, (_, index) => ({
    date: new Date(Date.parse(weekStart) + index * 86_400_000)
      .toISOString()
      .slice(0, 10),
    prayers: [],
    blocks: [],
    sessions: [],
  }))

/** A focus block of a day, from `start` to `end` (`HH:MM`), with no area and no division. */
export const weekBlockFixture = (
  overrides: Partial<TodayBlockDto> = {},
): TodayBlockDto => ({
  name: 'after_dhuhr',
  start: '13:00',
  end: '15:00',
  durationMinutes: 120,
  type: 'focus',
  exists: true,
  areaId: null,
  plannedMinutes: null,
  division: null,
  ...overrides,
})

export const weekAreaFixture = (
  overrides: Partial<WeekAreaDto> = {},
): WeekAreaDto => ({
  areaId: WORK_ID,
  points: 6,
  plannedMinutes: 750,
  loggedMinutes: 300,
  expanded: true,
  tasks: [],
  ...overrides,
})

/**
 * The current week of 14 December 2026 on its third day: Work (6 points) holds a goal task, an in-progress task and a
 * done one; Study (3 points) is folded with a not-this-week task; 2 sessions logged.
 */
export const weekDtoFixture = (overrides: Partial<WeekDto> = {}): WeekDto => {
  const goal = taskFixture({
    id: GOAL_TASK_ID,
    title: 'إطلاق الصفحة',
    isGoal: true,
  })
  const week: WeekDto = {
    weekStart: '2026-12-14',
    isCurrent: true,
    isPast: false,
    plan: planFixture({ goalTasks: [goal] }),
    targetMinutes: 1140,
    loggedMinutes: 660,
    activeDays: 2,
    areas: [
      weekAreaFixture({
        tasks: [
          goal,
          taskFixture({
            id: 'c1a2b3c4-d5e6-4f70-8a91-b2c3d4e5f603',
            title: 'تصميم الشعار',
            state: 'in_progress',
          }),
          taskFixture({
            id: 'c1a2b3c4-d5e6-4f70-8a91-b2c3d4e5f604',
            title: 'كتابة النص',
            doneAt: '2026-12-15T10:00:00.000Z',
            state: 'done',
          }),
        ],
      }),
      weekAreaFixture({
        areaId: STUDY_ID,
        points: 3,
        plannedMinutes: 390,
        loggedMinutes: 0,
        expanded: false,
        tasks: [
          taskFixture({
            id: 'c1a2b3c4-d5e6-4f70-8a91-b2c3d4e5f605',
            title: 'قراءة الفصل الثالث',
            areaId: STUDY_ID,
            thisWeek: false,
          }),
        ],
      }),
    ],
    days: days('2026-12-14').map((day, index) =>
      index === 0
        ? {
            ...day,
            sessions: [
              sessionDtoFixture({
                id: 's1',
                date: day.date,
                block: 'after_fajr',
                minutes: 90,
              }),
              sessionDtoFixture({
                id: 's2',
                date: day.date,
                block: 'after_dhuhr',
                minutes: 30,
              }),
            ],
          }
        : day,
    ),
  }
  return { ...week, ...overrides }
}

export const habitFixture = (overrides: Partial<HabitDto> = {}): HabitDto => ({
  id: 'd1a2b3c4-d5e6-4f70-8a91-b2c3d4e5f601',
  name: 'قراءة القرآن',
  swatch: 'forest',
  block: 'after_fajr',
  minutes: 30,
  position: 0,
  window: { block: 'after_fajr', start: '06:30', end: '07:00', moved: false },
  status: 'upcoming',
  streak: { current: 2, best: 5, restDayUsedThisWeek: false, consistency: 0.8 },
  week: [
    { date: '2026-12-14', state: 'done' },
    { date: '2026-12-15', state: 'late' },
    { date: '2026-12-16', state: 'today' },
    { date: '2026-12-17', state: 'ahead' },
    { date: '2026-12-18', state: 'ahead' },
    { date: '2026-12-19', state: 'ahead' },
    { date: '2026-12-20', state: 'ahead' },
  ],
  slipping: false,
  ...overrides,
})

export const CARRY_TASK_ID = 'c1a2b3c4-d5e6-4f70-8a91-b2c3d4e5f610'
export const DROP_TASK_ID = 'c1a2b3c4-d5e6-4f70-8a91-b2c3d4e5f611'

/**
 * The recap of the week of 14 December 2026: Work got 8 h of 12 h 30, Study 2 h of 6 h 30, over Monday and Tuesday; the
 * goal has 1 of 2 tasks done; two open tasks to carry over, one per area.
 */
export const recapFixture = (
  overrides: Partial<WeekRecapDto> = {},
): WeekRecapDto => ({
  weekStart: '2026-12-14',
  goal: {
    goalText: 'إطلاق النسخة الأولى من الموقع',
    doneCount: 1,
    totalCount: 2,
  },
  areas: [
    {
      areaId: WORK_ID,
      points: 6,
      plannedMinutes: 750,
      loggedMinutes: 480,
    },
    {
      areaId: STUDY_ID,
      points: 3,
      plannedMinutes: 390,
      loggedMinutes: 120,
    },
  ],
  days: [14, 15, 16, 17, 18, 19, 20].map((day) => ({
    date: `2026-12-${day}`,
    note: day === 15 ? 'يوم طويل ومفيد' : null,
    areas:
      day === 14
        ? [{ areaId: WORK_ID, minutes: 180 }]
        : day === 15
          ? [
              { areaId: WORK_ID, minutes: 300 },
              { areaId: STUDY_ID, minutes: 120 },
            ]
          : [],
  })),
  best: { prayer: 'fajr', minutes: 240 },
  habit: { name: 'أذكار الصباح', done: 6, total: 7 },
  carryOver: [
    {
      areaId: WORK_ID,
      tasks: [taskFixture({ id: CARRY_TASK_ID, title: 'تصميم الشعار' })],
    },
    {
      areaId: STUDY_ID,
      tasks: [
        taskFixture({
          id: DROP_TASK_ID,
          title: 'قراءة الفصل الثالث',
          areaId: STUDY_ID,
        }),
      ],
    },
  ],
  ...overrides,
})
