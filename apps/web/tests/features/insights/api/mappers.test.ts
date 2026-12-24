import { describe, expect, it } from 'vitest'
import { toInsights } from '@/features/insights/api/mappers'
import { HABIT_ID, insightsFixture } from '../../../mocks/fixtures/insights'
import { habitFixture } from '../../../mocks/fixtures/weeks'

const TODAY = '2026-12-20'

describe('toInsights', () => {
  it('joins the names of areas and habits into the days', () => {
    const [day] = toInsights(
      insightsFixture(),
      [habitFixture({ id: HABIT_ID })],
      TODAY,
    ).days
    expect(day?.sessions.map(({ area }) => area.name)).toEqual([
      'العمل',
      'الدراسة',
    ])
    expect(day?.habits.map(({ name }) => name)).toEqual(['قراءة القرآن'])
  })

  it('leaves out a habit that is no longer listed', () => {
    expect(toInsights(insightsFixture(), [], TODAY).days[0]?.habits).toEqual([])
  })

  it('counts the days on record up to today, and knows a first week', () => {
    const month = toInsights(insightsFixture(), [], TODAY)
    expect(month).toMatchObject({ dayCount: 30, isFirstWeek: false })
    expect(
      toInsights(insightsFixture({ recordFrom: '2026-12-14' }), [], TODAY),
    ).toMatchObject({ dayCount: 7, isFirstWeek: true })
    expect(
      toInsights(insightsFixture({ recordFrom: '2026-12-13' }), [], TODAY),
    ).toMatchObject({ dayCount: 8, isFirstWeek: false })
  })
})
