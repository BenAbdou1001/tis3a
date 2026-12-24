import { describe, expect, it } from 'vitest'
import { weekRing } from '@/features/week/lib/ring'
import { STUDY_ID } from '../../../mocks/fixtures/areas'
import { weekViewFixture } from '../../../mocks/week-view'

describe('weekRing', () => {
  it('fills the points of an area one after the other', () => {
    // Work: 6 points of 750 minutes with 300 logged, so 2.4 points; Study: 3 points, nothing yet.
    const ring = weekRing(weekViewFixture().areas, null)
    expect(ring).toHaveLength(9)
    expect(ring.slice(0, 4).map(({ fill }) => fill)).toEqual([
      1,
      1,
      expect.closeTo(0.4),
      0,
    ])
    expect(ring[8]).toEqual({ swatch: 'slate', fill: 0, strong: false })
  })

  it('makes the points of the area in view stand out', () => {
    expect(
      weekRing(weekViewFixture().areas, STUDY_ID).filter((p) => p.strong),
    ).toHaveLength(3)
  })

  it('is nine empty places without a plan', () => {
    expect(weekRing([], null)).toEqual(
      Array.from({ length: 9 }, () => ({ swatch: null, fill: 0 })),
    )
  })
})
