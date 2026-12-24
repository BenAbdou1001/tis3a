import { expect, it } from 'vitest'
import { arcPath } from '@/shared/lib/arc'

it('draws clockwise from the top', () => {
  expect(arcPath(100, 50, 0, 90)).toBe(
    'M100.00,50.00 A50 50 0 0 1 150.00,100.00',
  )
})
