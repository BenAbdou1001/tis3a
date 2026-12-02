import { describe, expect, it } from 'vitest'
import {
  MINUTES_PER_DAY,
  toMarks,
  toStrip,
} from '@/features/landing/api/mappers'
import {
  EXAMPLE_DAY,
  EXAMPLE_PRAYERS,
} from '@/features/landing/lib/example-day'

describe('toStrip', () => {
  it('keeps each segment as a flex weight in minutes, with the minute it starts at', () => {
    expect(
      toStrip([
        { minutes: 270, kind: 'rest' },
        { minutes: 30, kind: 'gap' },
      ]),
    ).toEqual([
      { start: 0, grow: 270, kind: 'rest' },
      { start: 270, grow: 30, kind: 'gap' },
    ])
  })
})

describe('toMarks', () => {
  it('turns the minute of the day into a percentage from the start edge', () => {
    expect(toMarks([{ id: 'dhuhr', time: '13:10', minute: 805 }])).toEqual([
      { id: 'dhuhr', time: '13:10', offset: 55.9 },
    ])
  })
})

describe('the example day', () => {
  it('fills exactly 24 hours', () => {
    const total = EXAMPLE_DAY.reduce((sum, { minutes }) => sum + minutes, 0)
    expect(total).toBe(MINUTES_PER_DAY)
  })

  it('has ten blocks and a 30-minute gap after each of the five prayers', () => {
    const gaps = EXAMPLE_DAY.filter(({ kind }) => kind === 'gap')
    expect(EXAMPLE_DAY.length - gaps.length).toBe(10)
    expect(gaps).toHaveLength(5)
    expect(gaps.every(({ minutes }) => minutes === 30)).toBe(true)
  })

  it('places every prayer marker inside its own gap', () => {
    let start = 0
    const gapRanges: [number, number][] = []
    for (const { minutes, kind } of EXAMPLE_DAY) {
      if (kind === 'gap') {
        gapRanges.push([start, start + minutes])
      }
      start += minutes
    }
    EXAMPLE_PRAYERS.forEach(({ minute }, index) => {
      const [from, to] = gapRanges[index]
      expect(minute).toBeGreaterThanOrEqual(from)
      expect(minute).toBeLessThanOrEqual(to)
    })
  })
})
