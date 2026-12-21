import { describe, expect, it } from 'vitest'
import { toRecap, toWrapUpWeek } from '@/features/wrapup/api/mappers'
import { areasFixture, STUDY_ID, WORK_ID } from '../../../mocks/fixtures/areas'
import { meFixture } from '../../../mocks/fixtures/auth'
import { planFixture } from '../../../mocks/fixtures/plans'
import { todayFixture } from '../../../mocks/fixtures/today'
import { CARRY_TASK_ID, recapFixture } from '../../../mocks/fixtures/weeks'

describe('toRecap', () => {
  it('joins areas with their names and dots, keeping the gap order', () => {
    const recap = toRecap(recapFixture(), areasFixture())
    expect(recap.goal).toEqual({
      text: 'إطلاق النسخة الأولى من الموقع',
      done: 1,
      total: 2,
    })
    expect(recap.areas.map((a) => [a.id, a.name, a.swatch])).toEqual([
      [WORK_ID, 'العمل', 'violet'],
      [STUDY_ID, 'الدراسة', 'slate'],
    ])
    expect(recap.areas[0]).toMatchObject({
      plannedMinutes: 750,
      loggedMinutes: 480,
      plannedPct: 67,
      actualPct: 80,
    })
    expect(recap.carryOver[0]).toEqual({
      areaId: WORK_ID,
      name: 'العمل',
      swatch: 'violet',
      tasks: [{ id: CARRY_TASK_ID, title: 'تصميم الشعار' }],
    })
  })

  it('keeps the id as name for an area missing from the list', () => {
    const recap = toRecap(recapFixture(), [])
    expect(recap.areas[0]).toMatchObject({ name: WORK_ID, swatch: 'slate' })
  })
})

describe('toWrapUpWeek', () => {
  const me = meFixture()
  const today = todayFixture({ date: '2026-12-22' })
  const plan = (weekStart: string, status: 'active' | 'wrapped') =>
    planFixture({ weekStart, status })

  it("takes the week from the server's date, not the device clock", () => {
    expect(
      toWrapUpWeek(me, todayFixture({ date: '2026-12-20' }), null, null),
    ).toEqual({
      weekStart: '2026-12-14',
      nextWeekStart: '2026-12-21',
      userId: me.id,
      done: false,
    })
  })

  it('closes last week first while its plan is still open', () => {
    expect(
      toWrapUpWeek(me, today, plan('2026-12-14', 'active'), null).weekStart,
    ).toBe('2026-12-14')
  })

  it('is done once this week is wrapped and last week is closed', () => {
    expect(
      toWrapUpWeek(
        me,
        today,
        plan('2026-12-14', 'wrapped'),
        plan('2026-12-21', 'wrapped'),
      ),
    ).toEqual({
      weekStart: '2026-12-21',
      nextWeekStart: '2026-12-28',
      userId: me.id,
      done: true,
    })
  })
})
