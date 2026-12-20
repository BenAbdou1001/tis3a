import { describe, expect, it } from 'vitest'
import { toInsights } from '@/features/insights/api/mappers'
import { areasFixture, STUDY_ID, WORK_ID } from '../../../mocks/fixtures/areas'
import { HABIT_ID, insightsFixture } from '../../../mocks/fixtures/insights'
import { habitFixture } from '../../../mocks/fixtures/weeks'

describe('toInsights', () => {
  it('joins areas and habits with their names', () => {
    const insights = toInsights(insightsFixture(), areasFixture(), [
      habitFixture({ id: HABIT_ID }),
    ])
    expect(insights.areas.map((a) => a.name)).toEqual(['العمل', 'الدراسة'])
    expect(insights.habits[0]?.name).toBe('قراءة القرآن')
  })

  it('names a deleted area or habit with the catalogue fallback', () => {
    const insights = toInsights(
      insightsFixture({
        areas: [{ areaId: STUDY_ID, plannedMinutes: 0, loggedMinutes: 60 }],
      }),
      areasFixture().filter((area) => area.id === WORK_ID),
      [],
    )
    expect(insights.areas[0]?.name).toBe('مجال محذوف')
    expect(insights.habits[0]?.name).toBe('عادة')
  })

  it('keeps at most four sentences, and none without observations', () => {
    const steady = {
      key: 'habitSteady',
      params: { habitId: HABIT_ID, done: 6, daysOnRecord: 7 },
    } as const
    const five = insightsFixture({
      observations: [steady, steady, steady, steady, steady],
    })
    expect(toInsights(five, [], []).sentences).toHaveLength(4)
    expect(
      toInsights(insightsFixture({ observations: [] }), [], []).sentences,
    ).toEqual([])
  })
})
