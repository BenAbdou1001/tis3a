import type { Prayer } from '@tis3a/contracts'

export interface SkyPrayer {
  name: Prayer
  minute: number
}

/** A day as the sky draws it; minutes since local midnight. */
export interface SkyDay {
  prayers: SkyPrayer[]
  sessions: { start: number; minutes: number; areaId: string }[]
}

/** The drawing's box. */
export const SKY_BOX = '0 0 1200 580'

/** The day's hours on the sky: Fajr to Isha, further when a session starts before or ends after them. */
export function skyHours({ sessions, prayers }: SkyDay) {
  return {
    from: Math.min(
      ...prayers.map((p) => p.minute),
      ...sessions.map((s) => s.start),
    ),
    to: Math.max(
      ...prayers.map((p) => p.minute),
      ...sessions.map((s) => s.start + s.minutes),
    ),
  }
}

/** Where a minute stands on the arc, 0…1; the ends of the day stay a little above the horizon. */
export const skyAt = (
  minute: number,
  { from, to }: { from: number; to: number },
) => 0.05 + (0.9 * (minute - from)) / (to - from)

/** A place on the arc; `sign` 1 runs left to right, -1 right to left. */
export const skyPoint = (at: number, sign: number) =>
  `${(600 - sign * 480 * Math.cos(Math.PI * at)).toFixed(1)} ${(540 - 470 * Math.sin(Math.PI * at)).toFixed(1)}`

export const skyArc = (a: number, b: number, sign: number) =>
  `M${skyPoint(a, sign)} A480 470 0 0 ${sign === 1 ? 1 : 0} ${skyPoint(b, sign)}`

/** The part of a session done when the clock shows `minute`, 0…1. */
export const doneAt = (
  { start, minutes }: { start: number; minutes: number },
  minute: number,
) => Math.min(1, Math.max(0, (minute - start) / minutes))

export type SkyTone = 'dawn' | 'day' | 'asr' | 'dusk' | 'night'

/** The colours of each light, on the element that holds the sky. */
export const SKY_TONES: Readonly<Record<SkyTone, string>> = {
  dawn: 'theme-light bg-[color-mix(in_oklab,var(--primary)_14%,var(--background))]',
  day: 'theme-light bg-background',
  asr: 'theme-light bg-[color-mix(in_oklab,var(--swatch-ochre)_20%,var(--background))]',
  dusk: 'theme-dark bg-[color-mix(in_oklab,var(--swatch-violet)_28%,var(--background))]',
  night: 'theme-dark bg-background',
}

/** The light of the sky at a minute, from the day's own prayers. */
export function skyTone(
  minute: number,
  prayers: readonly SkyPrayer[],
): SkyTone {
  const [fajr = 0, dhuhr = 0, asr = 0, maghrib = 0, isha = 0] = prayers.map(
    (p) => p.minute,
  )
  if (minute < fajr + (dhuhr - fajr) / 4) {
    return 'dawn'
  }
  if (minute < asr) {
    return 'day'
  }
  if (minute < maghrib) {
    return 'asr'
  }
  return minute < isha ? 'dusk' : 'night'
}
