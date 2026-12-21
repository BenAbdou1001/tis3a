import { describe, expect, it } from 'vitest'
import * as mappers from '@/features/legal/api/mappers'

describe('legal mappers', () => {
  it('maps nothing: the privacy policy is static text with no API', () => {
    expect(Object.keys(mappers)).toEqual([])
  })
})
