import { createIsomorphicFn } from '@tanstack/react-start'
import { getRequestHeader } from '@tanstack/react-start/server'
import { readCookie } from './cookies'

interface FirstWeekHint {
  step: number | null
  from: string | null
}

// The server cannot read localStorage: the step and its first day are mirrored in a cookie, so that the first paint
// already holds what they put on the page. Without it the card drops in after hydration and pushes the page down.
const HINT = 'tis3a_first_week'
const ONE_YEAR = 60 * 60 * 24 * 365

export const requestCookies = createIsomorphicFn()
  .server((): string | undefined => {
    try {
      return getRequestHeader('cookie')
    } catch {
      // Outside a request (tests): none.
      return undefined
    }
  })
  .client((): string | undefined => document.cookie)

export function parseFirstWeekHint(
  cookies: string | undefined,
  owner: string | undefined,
): FirstWeekHint | null {
  const [who, step, from] = readCookie(cookies, HINT)?.split('|') ?? []
  return who && who === owner && Number(step) > 0
    ? { step: Number(step), from: from || null }
    : null
}

export function writeFirstWeekHint(
  owner: string,
  { step, from }: FirstWeekHint,
): void {
  const value = step === null ? '' : `${owner}|${step}|${from ?? ''}`
  const age = step === null ? 0 : ONE_YEAR
  document.cookie = `${HINT}=${value}; Path=/; Max-Age=${age}; SameSite=Lax`
}
