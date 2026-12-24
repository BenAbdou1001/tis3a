import { describe, expect, it } from 'vitest'
import { isSessionKnown } from '@/shared/lib/session-on-server'

describe('isSessionKnown', () => {
  it.each([
    ['signed in', 'tis3a_at=a; tis3a_csrf=c', true],
    ['never signed in', undefined, true],
    ['signed out', 'theme=dark', true],
    ['access run out, session not', 'theme=dark; tis3a_csrf=c', false],
  ])('%s', (_name, cookies, known) => {
    expect(isSessionKnown(cookies)).toBe(known)
  })
})
