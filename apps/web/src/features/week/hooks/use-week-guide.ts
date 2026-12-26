import { useCallback, useState } from 'react'
import {
  useFirstWeek,
  useFirstWeekStore,
} from '@/shared/stores/first-week-store'
import { useWeekOwner } from '../api/queries'
import type { WeekGuideStage } from '../lib/guide'
import type { WeekView } from '../types'

/** The guide on Week: what of the first visit still waits for this user, and what it says now. */
export function useWeekGuide() {
  const owner = useWeekOwner()
  const { weekGuide, offered } = useFirstWeek(owner)
  const update = useFirstWeekStore((state) => state.update)
  // `null` until the user moves it on, and once the dot is home.
  const [stage, setStage] = useState<WeekGuideStage | null>(null)
  const onHome = useCallback(() => setStage(null), [])
  return {
    waits: weekGuide,
    offered,
    stage,
    setStage,
    onHome,
    /** Over, or its rebalance is kept for when the week begins. */
    finish: ({ isCurrent, weekStart }: WeekView) => {
      if (owner) {
        update(
          owner,
          // Just taught or answered, the rebalance is not offered again this week.
          isCurrent
            ? { weekGuide: null, offered: weekStart }
            : { weekGuide: 'balance' },
        )
      }
      setStage('home')
    },
  }
}
