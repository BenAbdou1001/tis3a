import { describe, expect, it } from 'vitest'
import { toGoalTaskIds, toToday } from '@/features/today/api/mappers'
import { taskFixture } from '../../../mocks/fixtures/tasks'
import { STUDY_ID, WORK_ID } from '../../../mocks/fixtures/areas'
import { timerFixture, todayFixture } from '../../../mocks/fixtures/today'

describe('toToday', () => {
  const view = toToday(todayFixture({ serverNow: '2026-06-18T13:20:30.000Z' }))

  it('places the server clock in the local day from an adhan', () => {
    expect(view.serverMinute).toBe(14 * 60 + 20.5)
  })

  it('keeps only the blocks that exist, in minutes', () => {
    expect(view.blocks.map((b) => b.name)).not.toContain('before_isha')
    expect(view.blocks.at(-1)).toMatchObject({
      name: 'after_isha',
      start: 22 * 60 + 15,
      end: 1440,
    })
    expect(view.prayers[0]).toEqual({ name: 'fajr', minute: 4 * 60 + 15 })
  })

  it('maps sessions and the plan', () => {
    expect(view.sessions[0]).toMatchObject({
      id: 's1',
      start: 480,
      minutes: 60,
      block: 'after_fajr',
    })
    expect(view.plan).toMatchObject({
      goalDone: 1,
      goalTotal: 3,
      weekMinutes: 660,
    })
  })

  it('maps the timer to instants', () => {
    const timer = toToday(
      todayFixture({ timer: timerFixture({ targetMinutes: 60 }) }),
    ).timer
    expect(timer).toMatchObject({
      areaId: WORK_ID,
      startedAt: Date.parse('2026-06-18T13:00:00.000Z'),
      targetMinutes: 60,
      pausedAt: null,
    })
  })

  it('maps both kinds of recommendation', () => {
    const arrange = toToday(
      todayFixture({
        recommendation: {
          mode: 'arrange',
          areaId: WORK_ID,
          task: taskFixture({ notes: null }),
          reason: { areaId: WORK_ID, points: 4 },
        },
      }),
    ).recommendation
    expect(arrange).toMatchObject({
      mode: 'arrange',
      areaId: WORK_ID,
      points: 4,
      task: { title: 'كتابة صفحة الهبوط', notes: '', done: false },
    })
    const own = toToday(
      todayFixture({
        recommendation: {
          mode: 'own',
          areas: [{ areaId: STUDY_ID, points: 3, minutesLeft: 180 }],
        },
      }),
    ).recommendation
    expect(own).toEqual({
      mode: 'own',
      areas: [{ areaId: STUDY_ID, minutesLeft: 180 }],
    })
  })

  it('has no plan without one this week', () => {
    expect(toToday(todayFixture({ plan: null })).plan).toBeNull()
  })
})

describe('toGoalTaskIds', () => {
  it('keeps the goal tasks', () => {
    expect(
      toGoalTaskIds([
        taskFixture({ id: 'a', isGoal: true }),
        taskFixture({ id: 'b' }),
      ]),
    ).toEqual(['a'])
  })
})
