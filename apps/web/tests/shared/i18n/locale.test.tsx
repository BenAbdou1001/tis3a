import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { getRequestHeader } from '@tanstack/react-start/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LanguageToggle } from '@/shared/components/common/LanguageToggle'
import { ar } from '@/shared/i18n/ar'
import { en } from '@/shared/i18n/en'
import { t } from '@/shared/i18n/t'
import { dayMonth } from '@/shared/lib/date'
import { getLocale } from '@/shared/lib/locale'

// Tests run the server branch of `getLocale` (no Start transform), so the cookie arrives as the request header.
const useEnglish = () => {
  vi.mocked(getRequestHeader).mockReturnValue('tis3a_locale=en')
}

describe('language', () => {
  afterEach(() => {
    vi.mocked(getRequestHeader).mockReturnValue(undefined)
    document.cookie = 'tis3a_locale=; Path=/; Max-Age=0'
    vi.unstubAllGlobals()
  })

  it('is Arabic without a choice', () => {
    expect(getLocale()).toBe('ar')
    expect(t('shell.nav.today')).toBe(ar.shell.nav.today)
  })

  it('reads English from the cookie, with English plurals and a zero form that wins for 0', () => {
    useEnglish()
    expect(getLocale()).toBe('en')
    expect(t('shell.nav.today')).toBe('Today')
    expect(t('today.agenda.sessions', { count: 0 })).toBe('No sessions')
    expect(t('today.agenda.sessions', { count: 1 })).toBe('1 session')
    expect(t('today.agenda.sessions', { count: 12 })).toBe('12 sessions')
  })

  it('formats dates in the chosen language with Latin digits', () => {
    expect(dayMonth('2026-12-09')).toMatch(/^9 /)
    useEnglish()
    expect(dayMonth('2026-12-09')).toBe('9 December')
  })

  it('names every key of ar.ts in en.ts', () => {
    const keys = (node: object, prefix = ''): string[] =>
      Object.entries(node).flatMap(([key, value]) =>
        typeof value === 'string' || 'other' in value
          ? [`${prefix}${key}`]
          : keys(value as object, `${prefix}${key}.`),
      )
    expect(keys(en).sort()).toEqual(keys(ar).sort())
  })

  it('offers the other language in its own name, then stores it and reloads', async () => {
    const reload = vi.fn()
    vi.stubGlobal('location', { reload })
    render(<LanguageToggle />)
    const button = screen.getByRole('button')
    expect(button).toHaveTextContent('English')
    expect(button).toHaveAttribute('lang', 'en')

    await userEvent.click(button)

    expect(document.cookie).toContain('tis3a_locale=en')
    expect(reload).toHaveBeenCalledOnce()
  })
})
