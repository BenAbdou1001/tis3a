import { describe, expect, it } from 'vitest'
import { toGoalTaskIds, toToday } from '@/features/today/api/mappers'
import { taskFixture } from '../../../mocks/fixtures/tasks'
import { todayFixture } from '../../../mocks/fixtures/today'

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
