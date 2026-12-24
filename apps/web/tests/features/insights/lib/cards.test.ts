import type { InsightsDto } from '@tis3a/contracts'
import { describe, expect, it } from 'vitest'
import { toInsights } from '@/features/insights/api/mappers'
import { insightsCards, leadingArea } from '@/features/insights/lib/cards'
import type { InsightsPeriod } from '@/features/insights/types'
import { STUDY_ID, WORK_ID } from '../../../mocks/fixtures/areas'
import { insightsFixture } from '../../../mocks/fixtures/insights'

const make = (overrides: Partial<InsightsDto> = {}) =>
  toInsights(insightsFixture(overrides), [], '2026-12-20')

/** The fixture with the minutes each area had in the period before. */
const compared = (work: number, study: number) => {
  const dto = insightsFixture()
  return make({
    previous: { ...dto.focus, minutes: work + study },
    areas: dto.areas.map((area) => ({
      ...area,
      previousMinutes: area.areaId === WORK_ID ? work : study,
    })),
  })
}

const cardsOf = (
  insights = make(),
  period: InsightsPeriod = 'month',
  area = leadingArea(insights),
) =>
  Object.fromEntries(
    insightsCards(insights, period, area).map((card) => [card.id, card]),
  )

describe('leadingArea', () => {
  it('is the area that grew most, else the one with the most time', () => {
    expect(leadingArea(compared(430, 60))?.areaId).toBe(STUDY_ID)
    expect(leadingArea(compared(500, 200))?.areaId).toBe(WORK_ID)
    expect(leadingArea(make())?.areaId).toBe(WORK_ID)
  })
})

describe('insightsCards', () => {
  it('gives the five cards in the order of the row', () => {
    expect(
      insightsCards(make(), 'month', undefined).map(({ id }) => id),
    ).toEqual(['total', 'time', 'day', 'goal'])
    expect(Object.keys(cardsOf())).toEqual([
      'total',
      'area',
      'time',
      'day',
      'goal',
    ])
  })

  it('has no goal card without an achieved goal', () => {
    expect(cardsOf(make({ goals: [] })).goal).toBeUndefined()
  })

  it('compares the total with the period before', () => {
    expect(cardsOf(compared(430, 60)).total?.sentence).toBe(
      'أكثر من الشهر الماضي بـ 1\u00a0س\u00a050\u00a0د.',
    )
    expect(cardsOf(compared(500, 200), '3m').total?.sentence).toBe(
      'أقل من الأشهر الثلاثة قبلها بـ 1\u00a0س\u00a040\u00a0د.',
    )
    expect(cardsOf(compared(400, 200)).total?.sentence).toBe(
      'مثل الشهر الماضي تمامًا.',
    )
  })

  it('names the strongest week or month when there is nothing to compare', () => {
    expect(cardsOf().total?.sentence).toBe('أقوى أسابيعك 30 نوفمبر – 6 ديسمبر.')
    const dto = insightsFixture()
    const year = make({
      areaBarUnit: 'month',
      areas: dto.areas.map((area) => ({
        ...area,
        bars: [
          { start: '2026-10-01', minutes: 10 },
          { start: '2026-11-01', minutes: 90 },
        ],
      })),
    })
    expect(cardsOf(year, 'year').total?.sentence).toBe('أقوى شهورك نوفمبر.')
  })

  it('titles a first week and a custom period', () => {
    const first = make({ recordFrom: '2026-12-16', areaBarUnit: 'day' })
    expect(cardsOf(first).total).toMatchObject({
      title: 'أسبوعك الأول',
      sentence: 'كل ما سجّلته في هذه الفترة.',
    })
    expect(cardsOf(make(), 'custom').total?.title).toBe('21 نوفمبر – 20 ديسمبر')
  })

  it('says how a chosen area did, whichever it is', () => {
    const insights = compared(430, 60)
    const [work, study] = insights.areas
    expect(cardsOf(insights, 'month', study).area?.sentence).toBe(
      'زاد أكثر من غيره: 1\u00a0س\u00a030\u00a0د فوق الشهر الماضي.',
    )
    expect(cardsOf(insights, 'month', work).area?.sentence).toBe(
      'أكثر من الشهر الماضي بـ 20\u00a0د.',
    )
    const alone = make()
    expect(cardsOf(alone, 'month', alone.areas[1]).area?.sentence).toBe(
      '25٪ من وقتك كله.',
    )
  })

  it('gives the best time, the best day and the goal their sentences', () => {
    const { time, day, goal } = cardsOf()
    expect(time).toMatchObject({
      figure: 'بعد الفجر',
      sentence: '5\u00a0س من 10\u00a0س كانت في هذا الوقت.',
    })
    expect(day).toMatchObject({ figure: '5 س', sentence: 'الثلاثاء 8 ديسمبر.' })
    expect(goal).toMatchObject({
      figure: 'إطلاق الموقع',
      sentence: '7 – 13 ديسمبر، مع مهمتين أُنجزتا.',
    })
  })
})
