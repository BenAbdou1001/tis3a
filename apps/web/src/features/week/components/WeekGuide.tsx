import { FOCUS_POINTS } from '@tis3a/contracts'
import { useEffect, useState } from 'react'
import { GuideLater } from '@/shared/components/common/GuideLater'
import { GuideStop } from '@/shared/components/common/GuideStop'
import { Button } from '@/shared/components/ui/button'
import { useIsDesktop } from '@/shared/hooks/use-is-desktop'
import { t } from '@/shared/i18n/t'
import { canAnimate } from '@/shared/lib/animate'
import { duration } from '@/shared/lib/date'
import type { Behind } from '../lib/behind'
import type { WeekGuideStage } from '../lib/guide'
import type { WeekArea, WeekView } from '../types'

/** The nine points have come in. */
const ARRIVAL_MS = 1300
const STEPS = 3
const STEP_MINUTES = 30

interface WeekGuideProps {
  view: WeekView
  /** The area in view. */
  area: WeekArea | undefined
  /** The area that fell behind, for its stage. */
  behind: Behind | null
  stage: WeekGuideStage
  onStage: (stage: WeekGuideStage) => void
  /** The dot is back in the logo. */
  onHome: () => void
}

/** The guide of the first visit to Week, on the page itself, then the offer to rebalance; the practice is in its panel. */
export function WeekGuide({
  view,
  area,
  behind,
  stage,
  onStage,
  onHome,
}: WeekGuideProps) {
  const isDesktop = useIsDesktop()
  const [isReady, setIsReady] = useState(stage !== 'points')
  useEffect(() => {
    const timer = setTimeout(
      () => setIsReady(true),
      canAnimate() ? ARRIVAL_MS : 0,
    )
    return () => clearTimeout(timer)
  }, [])
  const [most] = [...view.areas].sort((a, b) => b.points - a.points)
  if (!isReady || !most) {
    return null
  }

  const button = `[data-guide="${isDesktop ? 'rebalance' : 'rebalance-phone'}"]`
  const says = {
    points: area
      ? {
          target: '[data-ring]',
          title: t('week.guide.share', {
            area: area.name,
            count: area.points,
            length: duration(area.plannedMinutes),
          }),
          text: t('week.guide.shareText'),
          step: 1,
        }
      : {
          target: `[data-tab="${most.id}"]`,
          title: t('week.guide.points.title'),
          text: t('week.guide.points.text', {
            length: duration(pointMinutes(view.targetMinutes)),
            area: most.name,
          }),
          step: 1,
        },
    times: {
      // The first planned time, or the calendar when it shows none.
      target:
        '[data-guide="times"] [data-planned], [data-guide="times"]:not(:has([data-planned]))',
      title: t('week.guide.times.title'),
      text: t(
        view.isCurrent ? 'week.guide.times.text' : 'week.guide.times.ahead',
      ),
      step: 2,
    },
    balance: {
      target: button,
      title: t('week.guide.balance.title'),
      text: t('week.guide.balance.text'),
      step: 3,
    },
    ahead: {
      target: '[data-ring]',
      title: t('week.guide.ahead.title'),
      text: t('week.guide.ahead.text'),
      step: undefined,
    },
    end: {
      target: button,
      title: t('week.guide.end.title'),
      text: t('week.guide.end.text'),
      step: undefined,
    },
    behind: {
      target: button,
      title: t('week.guide.behind.title', { area: behind?.area.name ?? '' }),
      text: t('week.guide.behind.text', {
        length: duration(behind?.minutes ?? 0),
      }),
      step: undefined,
    },
    home: { target: button, title: '', text: '', step: undefined },
  }[stage]
  const next: WeekGuideStage | null =
    stage === 'points'
      ? area
        ? 'times'
        : null
      : stage === 'times'
        ? view.isCurrent
          ? 'balance'
          : 'ahead'
        : null

  return (
    <GuideStop {...says} total={STEPS} home={stage === 'home'} onHome={onHome}>
      {says.step || stage === 'behind' ? (
        <GuideLater
          label={stage === 'behind' ? t('week.guide.behind.leave') : undefined}
          onClick={() => onStage('home')}
        />
      ) : (
        <Button onClick={() => onStage('home')}>{t('guide.ok')}</Button>
      )}
      {next ? (
        <Button onClick={() => onStage(next)}>{t('guide.next')}</Button>
      ) : null}
    </GuideStop>
  )
}

/** About what one point is worth, in the half hours the plan counts in. */
const pointMinutes = (targetMinutes: number) =>
  Math.max(1, Math.round(targetMinutes / FOCUS_POINTS / STEP_MINUTES)) *
  STEP_MINUTES
