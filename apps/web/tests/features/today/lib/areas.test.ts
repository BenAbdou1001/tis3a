import { describe, expect, it } from 'vitest'
import { toToday } from '@/features/today/api/mappers'
import { offeredAreas } from '@/features/today/lib/areas'
import { STUDY_ID, WORK_ID } from '../../../mocks/fixtures/areas'
import { todayFixture } from '../../../mocks/fixtures/today'

const area = (id: string) => ({ id, name: id, swatch: 'teal' as const })
const areas = [area(WORK_ID), area(STUDY_ID), area('other')]

describe('offeredAreas', () => {
  it("keeps the user's order, each with the minutes of today", () => {
    expect(
      offeredAreas(toToday(todayFixture()), areas).map((a) => [
        a.id,
        a.minutes,
      ]),
    ).toEqual([
      [WORK_ID, 90],
      [STUDY_ID, 45],
      ['other', 0],
    ])
  })

  it("puts the plan's areas for now first, in the plan's order", () => {
    const view = {
      ...toToday(todayFixture()),
      suggestedAreaIds: ['other', STUDY_ID],
    }
    expect(offeredAreas(view, areas).map((a) => a.id)).toEqual([
      'other',
      STUDY_ID,
      WORK_ID,
    ])
  })
})
