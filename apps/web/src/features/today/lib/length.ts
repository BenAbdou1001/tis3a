import type { TimerTargetMinutes } from '@tis3a/contracts'
import { TIMER_TARGET_MINUTES } from '@tis3a/contracts'

export const OPEN = 'open'
/** The length the next session starts with, as the select on the timer holds it. */
export type Length = typeof OPEN | `${TimerTargetMinutes}`
export const LENGTHS: Length[] = [
  ...TIMER_TARGET_MINUTES.map((minutes) => `${minutes}` as const),
  OPEN,
]

export const targetOf = (length: Length): TimerTargetMinutes | undefined =>
  length === OPEN ? undefined : (Number(length) as TimerTargetMinutes)
