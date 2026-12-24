import { describe, expect, it } from 'vitest'
import { toToday } from '@/features/today/api/mappers'
import { localMinute, nextPrayer, whereIsNow } from '@/features/today/lib/now'
import { todayFixture } from '../../../mocks/fixtures/today'

const view = toToday(todayFixture({ serverNow: '2026-06-18T13:20:00.000Z' }))
const at = (time: string) => {
  const [h = 0, m = 0] = time.split(':').map(Number)
  return h * 60 + m
}

describe('localMinute', () => {
  it('moves on from the server minute with the device clock', () => {
    expect(localMinute(view, 1_000, 1_000)).toBe(at('14:20'))
    expect(localMinute(view, 1_000, 1_000 + 61_000)).toBe(at('14:21'))
  })

  it('never goes back when the answer is newer than the last tick', () => {
    expect(localMinute(view, 61_000, 1_000)).toBe(at('14:20'))
  })

  it('stays inside the day', () => {
    expect(localMinute(view, 0, 24 * 3_600_000)).toBe(1439)
  })
})

describe('whereIsNow', () => {
  it('finds the block', () => {
    expect(whereIsNow(view, at('14:20'))).toMatchObject({
      kind: 'block',
      block: { name: 'after_dhuhr' },
    })
  })

  it('is the prayer gap after an adhan, with the next block', () => {
    expect(whereIsNow(view, at('20:20'))).toMatchObject({
      kind: 'prayer',
      prayer: { name: 'maghrib' },
      nextBlock: { name: 'after_maghrib' },
    })
  })

  it('is neither once the gap is over and no block holds the minute', () => {
    const noIsha = {
      ...view,
      blocks: view.blocks.filter((b) => b.name !== 'after_isha'),
    }
    expect(whereIsNow(noIsha, at('23:00'))).toEqual({ kind: 'night' })
  })
})

describe('nextPrayer', () => {
  it('counts the minutes to the next adhan, none after Isha', () => {
    expect(nextPrayer(view, at('14:20'))).toMatchObject({
      prayer: { name: 'asr' },
      minutesLeft: 150,
    })
    expect(nextPrayer(view, at('22:00'))).toBeNull()
  })
})
