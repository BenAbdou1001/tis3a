import { describe, expect, it } from 'vitest'
import { mergeCookies, readCookie } from '@/shared/lib/cookies'

describe('readCookie', () => {
  it('reads one cookie from a cookie string', () => {
    expect(readCookie('a=1; tis3a_csrf=tok=en; b=2', 'tis3a_csrf')).toBe(
      'tok=en',
    )
  })

  it.each([[undefined], [''], ['a=1']])(
    'returns undefined for %j',
    (header) => {
      expect(readCookie(header, 'tis3a_csrf')).toBeUndefined()
    },
  )
})

describe('mergeCookies', () => {
  it('replaces cookies that were set again and keeps the others', () => {
    expect(
      mergeCookies('tis3a_at=old; theme=dark', [
        'tis3a_at=new; Path=/; HttpOnly',
        'tis3a_csrf=c1; Path=/',
      ]),
    ).toBe('tis3a_at=new; theme=dark; tis3a_csrf=c1')
  })

  it('works without an incoming cookie', () => {
    expect(mergeCookies(undefined, ['a=1; Path=/'])).toBe('a=1')
  })
})
