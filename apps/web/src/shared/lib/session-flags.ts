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

const GUIDE_LATER = 'guide-later:'

/** Set once a guide was put off in this tab. */
export const guideLaterFlag = (guide: string) => `${GUIDE_LATER}${guide}`

export function clearGuideLater(): void {
  try {
    for (const key of Object.keys(window.sessionStorage)) {
      if (key.startsWith(GUIDE_LATER)) {
        window.sessionStorage.removeItem(key)
      }
    }
  } catch {
    // Nothing was kept.
  }
}

/** Set once the week was wrapped up in this tab: Today then offers its image, even when it was last week. */
export const weekReviewedFlag = (weekStart: string) =>
  `week-reviewed:${weekStart}`

/** For a store that must still be there the next day. What it keeps names its user, and signing out empties it. */
export const deviceStorage = createJSONStorage(() => window.localStorage)
