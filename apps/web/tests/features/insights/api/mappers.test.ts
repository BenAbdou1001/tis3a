import { describe, expect, it } from 'vitest'
import { toInsights } from '@/features/insights/api/mappers'
import { STUDY_ID } from '../../../mocks/fixtures/areas'
import { HABIT_ID, insightsFixture } from '../../../mocks/fixtures/insights'
import { habitFixture } from '../../../mocks/fixtures/weeks'

describe('toInsights', () => {
  it('keeps the area names from the API and joins habits with their names', () => {
    const insights = toInsights(insightsFixture(), [
      habitFixture({ id: HABIT_ID }),
    ])
    expect(insights.areas.map((a) => a.name)).toEqual(['العمل', 'الدراسة'])
    expect(insights.habits[0]?.name).toBe('قراءة القرآن')
  })

  it('names an archived area from the API row, a deleted habit with the catalogue fallback', () => {
    const insights = toInsights(
      insightsFixture({
        areas: [
          {
            areaId: STUDY_ID,
            name: 'دراسة قديمة',
            swatch: 'teal',
            plannedMinutes: 0,
            loggedMinutes: 60,
          },
        ],
        observations: [
          {
            key: 'planGap',
            params: {
              areaId: STUDY_ID,
              plannedMinutes: 300,
              loggedMinutes: 60,
            },
          },
        ],
      }),
      [],
    )
    expect(insights.areas[0]).toMatchObject({
      name: 'دراسة قديمة',
      swatch: 'teal',
    })
    expect(insights.sentences[0]).toContain('دراسة قديمة')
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
    expect(toInsights(five, []).sentences).toHaveLength(4)
    expect(
      toInsights(insightsFixture({ observations: [] }), []).sentences,
    ).toEqual([])
  })
})
