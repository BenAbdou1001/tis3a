import type { TodayNow, TodayView } from '../types'

/** The 30 minutes after an adhan before the next block (domain rule, as the API's `PrayerGapMinutes`). */
const PRAYER_GAP = 30
const LAST_MINUTE = 1439

/** The local minute of the day at `nowMs`: the server's minute moved on by the device clock since it answered. */
export function localMinute(
  view: TodayView,
  receivedAt: number,
  nowMs: number,
): number {
  // `nowMs` ticks once a minute, so a fresh answer can be newer than it: never count back from the server.
  const minute = Math.floor(
    view.serverMinute + Math.max(0, nowMs - receivedAt) / 60_000,
  )
  return Math.min(LAST_MINUTE, Math.max(0, minute))
}

/** Where `minute` falls, as the API's `whereIsNow` decides it. */
export function whereIsNow(view: TodayView, minute: number): TodayNow {
  const block = view.blocks.find((b) => b.start <= minute && minute < b.end)
  if (block) {
    return { kind: 'block', block }
  }
  const prayer = view.prayers.filter((p) => p.minute <= minute).at(-1)
  if (prayer && minute < prayer.minute + PRAYER_GAP) {
    return {
      kind: 'prayer',
      prayer,
      nextBlock: view.blocks.find((b) => b.start > minute) ?? null,
    }
  }
  return { kind: 'night' }
}

/** The next adhan of today and the minutes to it; `null` after Isha. */
export function nextPrayer(view: TodayView, minute: number) {
  const prayer = view.prayers.find((p) => p.minute > minute)
  return prayer ? { prayer, minutesLeft: prayer.minute - minute } : null
}
