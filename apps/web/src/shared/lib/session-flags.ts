import { createJSONStorage } from 'zustand/middleware'

// Flags kept for the browser tab's session: a reload keeps them, a new tab starts clean. Storage can be off (private
// mode, server render): then nothing is kept and every flag reads unset.

export function hasSessionFlag(key: string): boolean {
  try {
    return window.sessionStorage.getItem(key) !== null
  } catch {
    return false
  }
}

export function setSessionFlag(key: string): void {
  try {
    window.sessionStorage.setItem(key, '1')
  } catch {
    // Nothing kept; the flag simply reads unset next time.
  }
}

/** For a store that must still be there the next day. What it keeps names its user, and signing out empties it. */
export const deviceStorage = createJSONStorage(() => window.localStorage)
