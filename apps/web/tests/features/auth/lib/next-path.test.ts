import { describe, expect, it } from 'vitest'
import { isLocalPath } from '@/features/auth'

describe('isLocalPath', () => {
  it.each(['/week', '/week?week=2026-12-14', '/settings#top'])(
    'accepts %s',
    (v) => {
      expect(isLocalPath(v)).toBe(true)
    },
  )

  it.each([
    'week',
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    '',
  ])('rejects %j', (v) => {
    expect(isLocalPath(v)).toBe(false)
  })
})
