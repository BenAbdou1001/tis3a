import { describe, expect, it } from 'vitest'
import { targetIndex } from '@/shared/lib/drag-reorder'

describe('targetIndex', () => {
  // Three rows of 50 px.
  const middles = [25, 75, 125]

  it('stays until the middle of a neighbour is passed', () => {
    expect(targetIndex(middles, 0, 49)).toBe(0)
    expect(targetIndex(middles, 0, 51)).toBe(1)
  })

  it('counts the rows passed in both directions and stops at the ends', () => {
    expect(targetIndex(middles, 0, 500)).toBe(2)
    expect(targetIndex(middles, 2, -51)).toBe(1)
    expect(targetIndex(middles, 2, -500)).toBe(0)
  })
})
