import { describe, expect, it } from 'vitest'
import { methodOf } from '@/features/onboarding/lib/method'

describe('methodOf', () => {
  it.each([
    ['DZ', 'algeria'],
    ['EG', 'egyptian'],
    ['SA', 'umm_al_qura'],
    ['TR', 'turkey'],
    ['PK', 'karachi'],
    ['MY', 'singapore'],
    ['US', 'isna'],
    ['GB', 'moonsighting'],
    // No method of its own: the Muslim World League.
    ['MA', 'mwl'],
    ['FR', 'mwl'],
    ['', 'mwl'],
  ])('starts %s on %s', (country, method) => {
    expect(methodOf(country)).toBe(method)
  })
})
