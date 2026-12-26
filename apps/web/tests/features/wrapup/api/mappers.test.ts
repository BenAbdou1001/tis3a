import { describe, expect, it } from 'vitest'
import { toRecap, toWrapUpWeek } from '@/features/wrapup/api/mappers'
import { areasFixture, STUDY_ID, WORK_ID } from '../../../mocks/fixtures/areas'
import { meFixture } from '../../../mocks/fixtures/auth'
import { planFixture } from '../../../mocks/fixtures/plans'
import { todayFixture } from '../../../mocks/fixtures/today'
import { CARRY_TASK_ID, recapFixture } from '../../../mocks/fixtures/weeks'

describe('toRecap', () => {
  it('joins areas with their names and dots, keeping their order', () => {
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
    })
    expect(recap.tasks[0]).toEqual({
      id: CARRY_TASK_ID,
      title: 'تصميم الشعار',
      area: { id: WORK_ID, name: 'العمل', swatch: 'violet' },
    })
    expect([recap.plannedMinutes, recap.loggedMinutes]).toEqual([1140, 600])
    expect(recap.days[1]).toMatchObject({
      minutes: 420,
      areas: [
        { name: 'العمل', minutes: 300 },
        { name: 'الدراسة', minutes: 120 },
      ],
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
      nextWeekEnd: '2026-12-27',
      userId: me.id,
      late: false,
      done: false,
    })
  })

  it('closes last week first while its plan is still open', () => {
    expect(
      toWrapUpWeek(me, today, plan('2026-12-14', 'active'), null),
    ).toMatchObject({ weekStart: '2026-12-14', late: true })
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
      nextWeekEnd: '2027-01-03',
      userId: me.id,
      late: false,
      done: true,
    })
  })
})
