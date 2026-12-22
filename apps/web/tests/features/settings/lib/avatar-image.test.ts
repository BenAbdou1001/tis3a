import { describe, expect, it } from 'vitest'
import { centredSquare } from '@/features/settings/lib/avatar-image'

describe('centredSquare', () => {
  it('keeps the middle of a wide or a tall picture, and all of a square one', () => {
    expect(centredSquare(400, 300)).toEqual({ x: 50, y: 0, side: 300 })
    expect(centredSquare(300, 500)).toEqual({ x: 0, y: 100, side: 300 })
    expect(centredSquare(64, 64)).toEqual({ x: 0, y: 0, side: 64 })
  })
})
