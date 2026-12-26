import { useHydrated } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useIsDesktop } from '@/shared/hooks/use-is-desktop'
import { prefersReducedMotion } from '@/shared/lib/motion'
import { weekLength } from '@/shared/lib/week'
import type { FirstWeek } from '@/shared/stores/first-week-store'
import type { TodayView } from '../types'

/** Days since Today was last opened that make a return. */
const AWAY_DAYS = 3

interface MorningOptions {
  view: TodayView | undefined
  minute: number
  /** The signed-in user; `undefined` until known. */
  owner: string | undefined
  first: FirstWeek
  /** Another guide has the page. */
  busy: boolean
  move: (patch: Partial<FirstWeek>) => void
}

/**
 * How Today opens the first time each day, from Fajr on: with the sky of the first morning after joining, or of a return after
 * days away (the result; it waits for a day with a plan and no running timer), else the guide's dot walks down to now.
 */
export function useMorning({
  view,
  minute,
  owner,
  first,
  busy,
  move,
}: MorningOptions) {
  const isDesktop = useIsDesktop()
  // The first render, the server's, has not read what this device keeps.
  const isHydrated = useHydrated()
  const date = view?.date ?? ''
  const { seen, morning } = first
  const prayer = (name: 'fajr' | 'maghrib') =>
    view?.prayers.find((entry) => entry.name === name)?.minute ?? Infinity
  const isNew =
    isHydrated &&
    Boolean(owner && view) &&
    seen !== date &&
    minute >= prayer('fajr')
  const isFirst = Boolean(morning && date >= morning)
  const isBack =
    Boolean(seen) && weekLength({ start: seen ?? '', end: date }) > AWAY_DAYS
  const plays =
    isNew &&
    (isFirst || isBack) &&
    view?.hasPlan === true &&
    view.timer === null &&
    minute < prayer('maghrib')

  useEffect(() => {
    if (isNew && !plays) {
      // The first visit on this device has no day before it.
      const walks = seen && !busy && isDesktop && !prefersReducedMotion()
      move({ seen: date, ...(walks ? { today: 'walk' } : null) })
    }
  }, [isNew, plays, seen, busy, isDesktop, date, move])

  return plays ? { isFirst, isBack } : null
}
