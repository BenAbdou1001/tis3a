// The running timer's arithmetic, for every place that shows it (Today's panel, the top bar). Instants in ms.
// Elapsed = (`pausedAt` ?? server now) − `startedAt` − `pausedSeconds`; client ticks never count (domain rule).
/**
 * The one mutation queue for every timer action (Today's panel and the top bar): a late answer to an earlier tap never
 * overwrites a later one.
 */
export const timerScope = { id: 'timer' }

export interface TimerClock {
  startedAt: number
  /** `null` = open (counts up). */
  targetMinutes: number | null
  pausedAt: number | null
  pausedSeconds: number
  /** The server clock when the timer was received. */
  serverNow: number
}

const pad = (value: number) => String(value).padStart(2, '0')

/** The server clock at `nowMs`: the timer's `serverNow` moved on by the device clock since it was received. */
export const serverClock = (
  timer: TimerClock,
  receivedAt: number,
  nowMs: number,
): number => timer.serverNow + Math.max(0, nowMs - receivedAt)

/** Whole seconds counted, from `startedAt` and `pausedSeconds` only (domain rule: client ticks never count). */
export function elapsedSeconds(
  timer: TimerClock,
  receivedAt: number,
  nowMs: number,
): number {
  const end = timer.pausedAt ?? serverClock(timer, receivedAt, nowMs)
  return Math.max(
    0,
    Math.floor((end - timer.startedAt) / 1000 - timer.pausedSeconds),
  )
}

/** "MM:SS", or "H:MM:SS" from an hour. */
const clock = (seconds: number) => {
  const hours = Math.floor(seconds / 3600)
  const rest = `${pad(Math.floor((seconds % 3600) / 60))}:${pad(seconds % 60)}`
  return hours > 0 ? `${hours}:${rest}` : rest
}

/**
 * What the timer shows: open counts up; a countdown counts down, then "+MM:SS" past zero (`over`).
 * `progress` (0–1) only for a countdown.
 */
export function readout(timer: TimerClock, elapsed: number) {
  if (timer.targetMinutes === null) {
    return { text: clock(elapsed), over: false, progress: null }
  }
  const left = timer.targetMinutes * 60 - elapsed
  return {
    text: left < 0 ? `+${clock(-left)}` : clock(left),
    over: left < 0,
    progress: Math.min(1, elapsed / (timer.targetMinutes * 60)),
  }
}

/**
 * The local minute a countdown ends, `null` for an open timer. Running, the end is a fixed instant, placed in the day
 * from `serverMinute` (the local minute of the timer's `serverNow`); paused, it moves on with `minute`.
 */
export function countdownEnd(
  timer: TimerClock,
  serverMinute: number,
  minute: number,
): number | null {
  if (timer.targetMinutes === null) {
    return null
  }
  const counted =
    (timer.pausedAt ?? timer.serverNow) -
    timer.startedAt -
    timer.pausedSeconds * 1000
  const leftMinutes = (timer.targetMinutes * 60_000 - counted) / 60_000
  return (timer.pausedAt === null ? serverMinute : minute) + leftMinutes
}
