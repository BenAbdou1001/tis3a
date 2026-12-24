import type { TodayDto } from '@tis3a/contracts'
import { describe, expect, it } from 'vitest'
import { toToday } from '@/features/today/api/mappers'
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

  it('maps sessions, and says whether the week is planned', () => {
    expect(view.sessions[0]).toMatchObject({
      id: 's1',
      start: 480,
      minutes: 60,
      block: 'after_fajr',
    })
    expect(view.hasPlan).toBe(true)
    expect(toToday(todayFixture({ plan: null })).hasPlan).toBe(false)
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

  it('reads the areas the plan offers for now from both kinds of recommendation', () => {
    const offered = (recommendation: TodayDto['recommendation']) =>
      toToday(todayFixture({ recommendation })).suggestedAreaIds
    expect(
      offered({
        mode: 'arrange',
        areaId: WORK_ID,
        task: null,
        reason: { areaId: WORK_ID, points: 4 },
      }),
    ).toEqual([WORK_ID])
    expect(
      offered({
        mode: 'own',
        areas: [
          { areaId: STUDY_ID, points: 3, minutesLeft: 180 },
          { areaId: WORK_ID, points: 2, minutesLeft: 90 },
        ],
      }),
    ).toEqual([STUDY_ID, WORK_ID])
    expect(offered(null)).toEqual([])
  })
})
