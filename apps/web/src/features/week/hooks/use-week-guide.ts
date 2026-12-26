import { useCallback, useState } from 'react'
import {
  useFirstWeek,
  useFirstWeekStore,
} from '@/shared/stores/first-week-store'
import { useWeekOwner } from '../api/queries'
import type { WeekGuideStage } from '../lib/guide'

/** The guide of the first visit to Week: what still waits for this user, and what it says now. */
export function useWeekGuide() {
  const owner = useWeekOwner()
  const { weekGuide } = useFirstWeek(owner)
  const update = useFirstWeekStore((state) => state.update)
  // `null` until the user moves it on, and once the dot is home.
  const [stage, setStage] = useState<WeekGuideStage | null>(null)
  const onHome = useCallback(() => setStage(null), [])
  return {
    waits: weekGuide,
    stage,
    setStage,
    onHome,
    /** Over, or its rebalance is kept for when the week begins. */
    finish: (hasBegun: boolean) => {
      if (owner) {
        update(owner, { weekGuide: hasBegun ? null : 'balance' })
      }
      setStage('home')
    },
  }
}
