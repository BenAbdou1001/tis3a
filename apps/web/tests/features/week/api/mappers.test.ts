import { describe, expect, it } from 'vitest'
import {
  toWeekClock,
  toWeekStart,
  toWeekTask,
  toWeekView,
} from '@/features/week/api/mappers'
import { areasFixture, STUDY_ID, WORK_ID } from '../../../mocks/fixtures/areas'
import { meFixture } from '../../../mocks/fixtures/auth'
import { planFixture } from '../../../mocks/fixtures/plans'
import { taskFixture } from '../../../mocks/fixtures/tasks'
import {
  weekAreaFixture,
  weekBlockFixture,
  weekDtoFixture,
} from '../../../mocks/fixtures/weeks'

describe('toWeekView', () => {
  it('names each area from the area list and keeps the API order', () => {
    const view = toWeekView(weekDtoFixture(), areasFixture())
    expect(
      view.areas.map((area) => [area.name, area.swatch, area.points]),
    ).toEqual([
      ['العمل', 'violet', 6],
      ['الدراسة', 'slate', 3],
    ])
  })

  it('leaves out an area missing from the list (archived)', () => {
    const view = toWeekView(
      weekDtoFixture({ areas: [weekAreaFixture({ areaId: 'gone' })] }),
      areasFixture(),
    )
    expect(view.areas).toEqual([])
  })

  it('lists every active area, in the plan or not', () => {
    const view = toWeekView(weekDtoFixture({ areas: [] }), areasFixture())
    expect(view.allAreas).toEqual([
      { id: WORK_ID, name: 'العمل', swatch: 'violet' },
      { id: STUDY_ID, name: 'الدراسة', swatch: 'slate' },
    ])
  })

  it('keeps only the areas a rebalance moved', () => {
    const plan = planFixture({
      rebalances: [
        {
          effectiveDate: '2026-12-16',
          appliedAt: '2026-12-16T13:05:00.000Z',
          before: { [WORK_ID]: 6, [STUDY_ID]: 3 },
          after: { [WORK_ID]: 4, [STUDY_ID]: 5 },
        },
        {
          effectiveDate: '2026-12-17',
          appliedAt: '2026-12-17T09:00:00.000Z',
          before: { [WORK_ID]: 4, [STUDY_ID]: 5 },
          after: { [WORK_ID]: 4, [STUDY_ID]: 5, new: 0 },
        },
      ],
    })
    const [first, second] =
      toWeekView(weekDtoFixture({ plan }), areasFixture()).plan?.rebalances ??
      []
    expect(first?.changes).toEqual([
      { areaId: WORK_ID, name: 'العمل', before: 6, after: 4 },
      { areaId: STUDY_ID, name: 'الدراسة', before: 3, after: 5 },
    ])
    expect(second?.changes).toEqual([])
  })

  it('has no plan when the week has none', () => {
    const view = toWeekView(weekDtoFixture({ plan: null }), areasFixture())
    expect(view.plan).toBeNull()
  })
})

describe('toWeekView days', () => {
  it('turns prayer times and sessions into minutes, with the area swatch', () => {
    const dto = weekDtoFixture()
    const view = toWeekView(
      {
        ...dto,
        days: dto.days.map((day, index) =>
          index === 0
            ? {
                ...day,
                prayers: [
                  { name: 'fajr', time: '06:10', at: '2026-12-14T05:10:00Z' },
                ],
              }
            : day,
        ),
      },
      areasFixture().filter((area) => area.id !== STUDY_ID),
    )
    const [monday] = view.days
    expect(monday?.prayers).toEqual([{ name: 'fajr', minute: 370 }])
    expect(monday?.sessions[0]).toMatchObject({
      id: 's1',
      start: 780,
      end: 870,
      swatch: 'violet',
    })
  })

  it('keeps the blocks that exist, in minutes, with their division', () => {
    const dto = weekDtoFixture()
    const view = toWeekView(
      {
        ...dto,
        days: [
          {
            ...dto.days[0]!,
            blocks: [
              weekBlockFixture({
                areaId: WORK_ID,
                division: {
                  start: '13:30',
                  parts: [{ areaId: null, minutes: 45 }],
                },
              }),
              weekBlockFixture({ name: 'before_asr', exists: false }),
            ],
          },
        ],
      },
      areasFixture(),
    )
    expect(view.days[0]?.blocks).toEqual([
      {
        name: 'after_dhuhr',
        start: 780,
        end: 900,
        type: 'focus',
        areaId: WORK_ID,
        plannedMinutes: null,
        division: { start: 810, parts: [{ areaId: null, minutes: 45 }] },
      },
    ])
  })
})

describe('toWeekTask', () => {
  it('reads done from doneAt and empties missing notes', () => {
    expect(
      toWeekTask(
        taskFixture({
          notes: null,
          doneAt: '2026-12-15T10:00:00.000Z',
          state: 'done',
        }),
      ),
    ).toMatchObject({
      notes: '',
      done: true,
      state: 'done',
    })
  })
})

describe('toWeekClock', () => {
  it('reads the day and the minute at the user’s place', () => {
    expect(
      toWeekClock('Africa/Algiers', new Date('2026-12-16T23:30:00Z')),
    ).toEqual({ today: '2026-12-17', minute: 30 })
  })
})

describe('toWeekStart', () => {
  const me = meFixture()
  const at = (weekStartDow: 0 | 6) => ({
    ...me,
    settings: { ...me.settings, timezone: 'Africa/Algiers', weekStartDow },
  })

  it('starts this week on the user’s week-start day at their place', () => {
    // Wednesday 16 December 2026, 23:30 UTC = Thursday 00:30 in Algiers; Monday start.
    expect(
      toWeekStart(at(0), undefined, new Date('2026-12-16T23:30:00Z')),
    ).toBe('2026-12-14')
  })

  it('moves a hand-edited ?week= to the start of its week', () => {
    expect(toWeekStart(at(0), '2026-12-16')).toBe('2026-12-14')
    expect(toWeekStart(at(0), '2026-12-14')).toBe('2026-12-14')
    // Sunday start (6): Wednesday 16 belongs to the week of Sunday 13.
    expect(toWeekStart(at(6), '2026-12-16')).toBe('2026-12-13')
  })
})
