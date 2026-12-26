import { FOCUS_POINTS } from '@tis3a/contracts'
import { useEffect, useState } from 'react'
import { GuideLater } from '@/shared/components/common/GuideLater'
import { GuideStop } from '@/shared/components/common/GuideStop'
import { Button } from '@/shared/components/ui/button'
import { useIsDesktop } from '@/shared/hooks/use-is-desktop'
import { t } from '@/shared/i18n/t'
import { duration } from '@/shared/lib/date'
import { plannedMinutes } from '../lib/allocation'

/** How long the dot stays in the ring as the point just taken. */
const CARRIED_MS = 1100
/** The last step of the guide of Week. */
const STEP = 3

interface RebalanceGuideProps {
  /** Every area, the plan's first: its points before (0 outside the plan) and now. */
  areas: { id: string; name: string; was: number; now: number }[]
  targetMinutes: number
  /** Being saved. */
  isPending: boolean
  onLater: () => void
  onUndo: () => void
  onApply: () => void
}

const never = () => {}

/** A rebalance to practise: take a point, give it, then put it back or keep it. It follows the points, so any move is right. */
export function RebalanceGuide({
  areas,
  targetMinutes,
  isPending,
  onLater,
  onUndo,
  onApply,
}: RebalanceGuideProps) {
  const isDesktop = useIsDesktop()
  const hasFree = areas.reduce((sum, { now }) => sum + now, 0) < FOCUS_POINTS
  // The dot is the point taken, in its open place, before it goes to "+". On phones the ring is out of view.
  const [hadFree, setHadFree] = useState(false)
  const [isCarried, setIsCarried] = useState(false)
  if (hasFree !== hadFree) {
    setHadFree(hasFree)
    setIsCarried(hasFree && isDesktop)
  }
  useEffect(() => {
    if (isCarried) {
      const timer = setTimeout(() => setIsCarried(false), CARRIED_MS)
      return () => clearTimeout(timer)
    }
  }, [isCarried])

  const about = (points: number) =>
    duration(plannedMinutes(points, targetMinutes))
  const stop = { step: STEP, total: STEP, home: false, onHome: never }

  if (hasFree) {
    const [least] = areas
      .filter(({ was, now }) => was > 0 && now >= was)
      .sort((a, b) => a.now - b.now)
    const taker = least ?? areas.find(({ was }) => was === 0)
    return (
      <GuideStop
        {...stop}
        target={
          isCarried
            ? '[data-open-point]'
            : taker
              ? `[data-points="${taker.id}"] button:last-of-type`
              : '[data-guide="rebalance-area"]'
        }
        onto={isCarried}
        title={t('plans.rebalance.guide.give.title')}
        text={
          taker
            ? t('plans.rebalance.guide.give.text', { area: taker.name })
            : t('plans.rebalance.guide.give.create')
        }
      >
        <GuideLater onClick={onLater} />
      </GuideStop>
    )
  }

  const from = areas.find(({ was, now }) => now < was)
  const to = areas.find(({ was, now }) => now > was)
  if (from && to) {
    return (
      <GuideStop
        {...stop}
        target="[data-ring]"
        title={t('plans.rebalance.guide.done.title')}
        text={t('plans.rebalance.guide.done.text', {
          to: to.name,
          toLength: about(to.now),
          from: from.name,
          fromLength: about(from.now),
        })}
      >
        <Button variant="ghost" disabled={isPending} onClick={onApply}>
          {t('plans.rebalance.guide.apply')}
        </Button>
        <Button disabled={isPending} onClick={onUndo}>
          {t('plans.rebalance.guide.undo')}
        </Button>
      </GuideStop>
    )
  }

  const [most] = [...areas].sort((a, b) => b.was - a.was)
  return most ? (
    <GuideStop
      {...stop}
      target={`[data-points="${most.id}"] button`}
      title={t('plans.rebalance.guide.take.title', { area: most.name })}
      text={t('plans.rebalance.guide.take.text')}
    >
      <GuideLater onClick={onLater} />
    </GuideStop>
  ) : null
}
