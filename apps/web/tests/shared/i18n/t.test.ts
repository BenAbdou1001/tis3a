import { describe, expect, it } from 'vitest'
import { ar } from '@/shared/i18n/ar'
import { errorMessage, t } from '@/shared/i18n/t'

describe('t', () => {
  it('returns the text of a nested key', () => {
    expect(t('shell.nav.today')).toBe(ar.shell.nav.today)
  })

  it('fails to compile for a key the catalogue does not have', () => {
    // @ts-expect-error `shell.nav.nowhere` is not in ar.ts, so `tsc` rejects it
    expect(t('shell.nav.nowhere')).toBe('shell.nav.nowhere')
  })

  it('fills {name} placeholders with Latin digits', () => {
    expect(t('common.ringLabel', { filled: 7 })).toBe('7 من 9')
  })

  it('keeps a placeholder it has no value for', () => {
    expect(t('common.ringLabel')).toBe('{filled} من 9')
  })

  it.each([
    [0, 'الآن'],
    [1, 'بعد دقيقة'],
    [2, 'بعد دقيقتين'],
    [3, 'بعد 3 دقائق'],
    [11, 'بعد 11 دقيقة'],
    [100, 'بعد 100 دقيقة'],
  ])('picks the Arabic plural form for %i', (count, expected) => {
    expect(t('time.inMinutes', { count })).toBe(expected)
  })
})

describe('errorMessage', () => {
  it('returns the message for module.statusCodeKey', () => {
    expect(errorMessage('app', 'forbidden')).toBe(ar.errors.app.forbidden)
  })

  it.each([
    ['an unknown key of a known module', 'app', 'nope'],
    ['an unknown module', 'plans', 'pointsNotNine'],
    ['a prototype member', 'constructor', 'name'],
    ['nothing at all', undefined, undefined],
  ])('falls back to the generic message for %s', (_name, module, key) => {
    expect(errorMessage(module, key)).toBe(ar.errors.generic)
  })
})
