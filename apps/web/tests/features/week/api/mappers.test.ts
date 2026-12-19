import { describe, expect, it } from 'vitest'
import {
  toFocusBands,
  toFocusBlocks,
  toWeekHabit,
  toWeekStart,
  toWeekTask,
  toWeekView,
} from '@/features/week/api/mappers'
import { areasFixture, STUDY_ID, WORK_ID } from '../../../mocks/fixtures/areas'
import { meFixture } from '../../../mocks/fixtures/auth'
import { planFixture } from '../../../mocks/fixtures/plans'
import { dayFixture } from '../../../mocks/fixtures/sessions'
import { taskFixture } from '../../../mocks/fixtures/tasks'
import {
  habitFixture,
  weekAreaFixture,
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

  it('counts done goal tasks and names the areas holding them', () => {
    const plan = planFixture({
      goalTasks: [
        taskFixture({
          id: 'a',
          areaId: STUDY_ID,
          doneAt: '2026-12-15T10:00:00.000Z',
        }),
        taskFixture({ id: 'b', areaId: WORK_ID }),
      ],
    })
    const view = toWeekView(weekDtoFixture({ plan }), areasFixture())
    expect(view.plan).toMatchObject({
      goalDone: 1,
      goalTotal: 2,
      goalAreas: ['العمل', 'الدراسة'],
      areaIds: [WORK_ID, STUDY_ID],
    })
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

  it('has no plan when the week has none, and lists every session by block', () => {
    const view = toWeekView(weekDtoFixture({ plan: null }), areasFixture())
    expect(view.plan).toBeNull()
    expect(view.sessions).toEqual([
      { block: 'after_fajr', minutes: 90 },
      { block: 'after_dhuhr', minutes: 30 },
    ])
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
    expect(view.gridRange).toEqual({ start: 300, end: 1440 })
  })
})

describe('toFocusBands', () => {
  it('keeps the existing focus blocks of each day, in minutes', () => {
    const [first, second] = dayFixture().blocks
    const bands = toFocusBands([
      dayFixture({
        blocks: [
          first!,
          { ...second!, type: 'rest' },
          { ...first!, name: 'before_dhuhr', exists: false },
        ],
      }),
    ])
    expect(bands).toEqual({
      '2026-12-18': [{ block: 'after_dhuhr', start: 770, end: 880 }],
    })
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

describe('toWeekHabit', () => {
  it('keeps the seven days of the week', () => {
    expect(toWeekHabit(habitFixture()).days).toHaveLength(7)
  })
})

describe('toFocusBlocks', () => {
  it('keeps the focus blocks only', () => {
    expect(
      toFocusBlocks([
        { block: 'before_fajr', type: 'rest' },
        { block: 'after_fajr', type: 'focus' },
      ]),
    ).toEqual(['after_fajr'])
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
