import { describe, expect, it } from 'vitest'
import {
  addPart,
  divisionOf,
  openTime,
  partAt,
  stepPart,
} from '@/features/today/lib/parts'
import type { TodayBlock } from '@/features/today/types'

const part = (areaId: string | null, minutes: number) => ({ areaId, minutes })
const block = (overrides: Partial<TodayBlock> = {}): TodayBlock => ({
  name: 'after_fajr',
  start: 400,
  end: 600,
  type: 'focus',
  areaId: 'a',
  plannedMinutes: 200,
  division: null,
  ...overrides,
})

describe('divisionOf', () => {
  it('reads the suggestion of an untouched block, from now when it runs', () => {
    expect(divisionOf(block(), 0)).toEqual({
      start: 400,
      parts: [part('a', 200)],
    })
    expect(divisionOf(block(), 500)).toEqual({
      start: 500,
      parts: [part('a', 100)],
    })
    // A session shorter than its block leaves the rest of it open.
    const short = block({ plannedMinutes: 90 })
    expect(divisionOf(short, 500).parts).toEqual([part('a', 90)])
    expect(divisionOf(short, 540).parts).toEqual([part('a', 60)])
    expect(divisionOf(block({ type: 'rest' }), 0).parts).toEqual([
      part(null, 200),
    ])
    expect(divisionOf(block({ areaId: null }), 0).parts).toEqual([])
  })

  it('keeps what the user chose, even nothing', () => {
    const division = { start: 450, parts: [] }
    expect(divisionOf(block({ division }), 500)).toBe(division)
  })
})

describe('addPart', () => {
  it('takes the open time first', () => {
    expect(addPart([], 'a', 200)).toEqual([part('a', 200)])
    expect(addPart([part('a', 60)], null, 200)).toEqual([
      part('a', 60),
      part(null, 140),
    ])
  })

  it('takes half of the longest part of a full block, in quarters of an hour', () => {
    expect(addPart([part('a', 60), part('b', 140)], 'c', 200)).toEqual([
      part('a', 60),
      part('b', 80),
      part('c', 60),
    ])
    // Too short for quarters: plain halves, and the few open minutes go along.
    expect(addPart([part('a', 20)], 'b', 25)).toEqual([
      part('a', 10),
      part('b', 15),
    ])
  })
})

describe('stepPart', () => {
  it('moves to the next quarter of an hour', () => {
    expect(stepPart([part('a', 137)], 0, 'shorter', 200)).toEqual([
      part('a', 135),
    ])
    expect(stepPart([part('a', 137)], 0, 'longer', 200)).toEqual([
      part('a', 150),
    ])
    expect(stepPart([part('a', 15)], 0, 'shorter', 200)).toBeNull()
  })

  it('takes from the longest other part once the block is full, never more than the block holds', () => {
    const full = [part('a', 60), part('b', 45), part('c', 95)]
    const next = stepPart(full, 0, 'longer', 200)
    expect(next).toEqual([part('a', 75), part('b', 45), part('c', 80)])
    expect(openTime(next ?? [], 200)).toBe(0)
    expect(
      stepPart([part('a', 185), part('b', 15)], 0, 'longer', 200),
    ).toBeNull()
    expect(stepPart([part('a', 200)], 0, 'longer', 200)).toBeNull()
  })
})

it('partAt gives the part holding a minute, none in the open time', () => {
  const division = { start: 400, parts: [part('a', 60), part(null, 30)] }
  expect(partAt(division, 400)?.areaId).toBe('a')
  expect(partAt(division, 460)?.areaId).toBeNull()
  expect(partAt(division, 490)).toBeUndefined()
})
