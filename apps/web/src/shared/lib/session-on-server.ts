import { createIsomorphicFn } from '@tanstack/react-start'
import { getRequestHeader } from '@tanstack/react-start/server'
import { readCookie } from './cookies'

/**
 * Whether the web server can tell who is asking. It cannot when the access cookie has run out and the session has not
 * (`tis3a_csrf` lives as long as it): the cookie that renews it goes to the API alone, so only the browser can.
 */
export const isSessionKnown = (cookies: string | undefined): boolean =>
  readCookie(cookies, 'tis3a_at') !== undefined ||
  readCookie(cookies, 'tis3a_csrf') === undefined

/** The `ssr` of every guarded route: with an unknown session the browser runs the guard, so nobody is signed out early. */
export const ssrWhenSessionKnown = createIsomorphicFn()
  .server(() => isSessionKnown(getRequestHeader('cookie')))
  .client(() => true)
