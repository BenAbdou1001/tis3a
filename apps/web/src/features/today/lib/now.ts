import type {
  Agenda,
  AgendaRow,
  TodayHabit,
  TodayNow,
  TodayView,
} from '../types'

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

/**
 * "Habit time": the undone habit whose window holds `minute` (the one ending first when windows overlap), as the API's
 * `now.habit`, moved on with the device clock. `skip` drops the habits set aside with "Focus instead".
 */
export function habitNow(
  view: TodayView,
  minute: number,
  skip: (habit: TodayHabit) => boolean,
): TodayHabit | null {
  return (
    view.habits
      .filter(
        (h) =>
          h.status !== 'done' &&
          h.status !== 'late' &&
          h.start <= minute &&
          minute < h.end &&
          !skip(h),
      )
      .sort((a, b) => a.end - b.end)[0] ?? null
  )
}

/** The next adhan of today and the minutes to it; `null` after Isha. */
export function nextPrayer(view: TodayView, minute: number) {
  const prayer = view.prayers.find((p) => p.minute > minute)
  return prayer ? { prayer, minutesLeft: prayer.minute - minute } : null
}

/** True when no focus block is left today. */
export function noFocusLeft(view: TodayView, minute: number): boolean {
  return !view.blocks.some((b) => b.type === 'focus' && b.end > minute)
}

/**
 * The day as rows: blocks with their sessions, prayers as anchors between them. Blocks over by `minute` (and the
 * prayers before them) fold into `past`; the prayer of a running gap stays ahead, it is "now".
 */
export function toAgenda(view: TodayView, minute: number): Agenda {
  const rows: (AgendaRow & { at: number; over: boolean })[] = [
    ...view.blocks.map((block) => ({
      kind: 'block' as const,
      block,
      sessions: view.sessions.filter((s) => s.block === block.name),
      at: block.start,
      over: block.end <= minute,
    })),
    ...view.prayers.map((prayer) => ({
      kind: 'prayer' as const,
      prayer,
      at: prayer.minute,
      over: prayer.minute + PRAYER_GAP <= minute,
    })),
  ].sort((a, b) => a.at - b.at)
  // Rows are in time order, so the ones over are a prefix.
  const overCount = rows.filter((row) => row.over).length
  const strip = ({ at: _at, over: _over, ...row }: (typeof rows)[number]) =>
    row as AgendaRow
  const past = rows.slice(0, overCount).map(strip)
  const pastSessions = past.flatMap((row) =>
    row.kind === 'block' ? row.sessions : [],
  )
  return {
    past,
    pastSessions: pastSessions.length,
    pastMinutes: pastSessions.reduce((sum, s) => sum + s.minutes, 0),
    ahead: rows.slice(overCount).map(strip),
  }
}
