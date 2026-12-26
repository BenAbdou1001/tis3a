import { describe, expect, it } from 'vitest'
import { canGoOn } from '@/features/plans/lib/guide'
import type { GuideFacts } from '@/features/plans/lib/guide'

const ALL: GuideFacts = { areas: 3, unnamed: false, total: 9, goalShort: false }

describe('canGoOn', () => {
  it.each<[number, Partial<GuideFacts>, boolean]>([
    [1, { areas: 0 }, false],
    [1, { unnamed: true }, false],
    [1, { total: 0, goalShort: true }, true],
    [2, { total: 8 }, false],
    [2, { goalShort: true }, true],
    [3, { goalShort: true }, false],
    // An earlier part undone holds back the later ones.
    [4, { total: 8 }, false],
    [6, { unnamed: true }, false],
    [6, {}, true],
  ])('part %i with %o: %s', (part, facts, expected) => {
    expect(canGoOn(part, { ...ALL, ...facts })).toBe(expected)
  })
})
