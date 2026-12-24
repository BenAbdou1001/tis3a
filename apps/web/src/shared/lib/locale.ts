import { createIsomorphicFn } from '@tanstack/react-start'
import { getRequestHeader } from '@tanstack/react-start/server'
import { readCookie } from './cookies'

export type Locale = 'ar' | 'en'

/** The languages the web app ships, Arabic first (decision D-06). */
export const LOCALES: readonly Locale[] = ['ar', 'en']

export const DIRECTION: Record<Locale, 'rtl' | 'ltr'> = { ar: 'rtl', en: 'ltr' }

// A cookie, not localStorage: the server reads it too, so the first paint already has the right language and direction.
const COOKIE = 'tis3a_locale'
const ONE_YEAR = 60 * 60 * 24 * 365

const fromCookies = (header: string | undefined): Locale =>
  readCookie(header, COOKIE) === 'en' ? 'en' : 'ar'

/** The language of this render: the request's cookie on the server, `document.cookie` in the browser. Arabic by default. */
export const getLocale = createIsomorphicFn()
  .server((): Locale => {
    try {
      return fromCookies(getRequestHeader('cookie'))
    } catch {
      // Outside a request (module load, tests): the default.
      return 'ar'
    }
  })
  .client((): Locale => fromCookies(document.cookie))

/** The physical side lines end on, for what takes no logical one: left in Arabic, right in English. */
export const endSide = (): 'left' | 'right' =>
  DIRECTION[getLocale()] === 'rtl' ? 'left' : 'right'

/** Stores the choice and reloads, so every string, date and the page direction switch together. */
export function setLocale(locale: Locale): void {
  document.cookie = `${COOKIE}=${locale}; Path=/; Max-Age=${ONE_YEAR}; SameSite=Lax`
  window.location.reload()
}
