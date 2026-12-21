import { describe, expect, it } from 'vitest'
import {
  DEMO_POINTS,
  givePoint,
  plannedMinutes,
  segmentOwners,
} from '@/features/onboarding/lib/demo'

describe('plannedMinutes', () => {
  it('turns points into half hours of the 19 h target', () => {
    expect(DEMO_POINTS.map((points) => plannedMinutes(points))).toEqual([
      510, 390, 240,
    ])
    expect(plannedMinutes(9)).toBe(19 * 60)
    expect(plannedMinutes(0)).toBe(0)
  })
})

describe('givePoint', () => {
  it('takes the point from the other area with the most points', () => {
    expect(givePoint([4, 3, 2], 2)).toEqual([3, 3, 3])
    expect(givePoint([4, 3, 2], 0)).toEqual([5, 2, 2])
  })

  it('keeps nine in total and never goes below zero', () => {
    expect(givePoint([9, 0, 0], 1)).toEqual([8, 1, 0])
    expect(givePoint([0, 9, 0], 1)).toEqual([0, 9, 0])
  })
})

describe('segmentOwners', () => {
  it('hands the nine ring segments out in area order', () => {
    expect(segmentOwners([4, 3, 2])).toEqual([0, 0, 0, 0, 1, 1, 1, 2, 2])
  })
})
