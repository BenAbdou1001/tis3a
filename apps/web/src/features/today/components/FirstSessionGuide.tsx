import { useEffect } from 'react'
import { GuideBar } from '@/shared/components/common/GuideBar'
import { GuideDot } from '@/shared/components/common/GuideDot'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { prefersReducedMotion } from '@/shared/lib/motion'
import type { FirstWeek } from '@/shared/stores/first-week-store'

/** Long enough for the dot to reach the logo. */
const HOME_MS = 1600
const SCROLL_DELAY_MS = 200

interface FirstSessionGuideProps {
  moment: NonNullable<FirstWeek['today']>
  /** A timer is on: the first session has begun. */
  running: boolean
  onMoment: (moment: FirstWeek['today']) => void
}

/** The end of the guide, on Today: the first session and its colour in the day, then the dot goes back into the logo. */
export function FirstSessionGuide({
  moment,
  running,
  onMoment,
}: FirstSessionGuideProps) {
  useEffect(() => {
    if (moment === 'home') {
      const timer = setTimeout(() => onMoment(null), HOME_MS)
      return () => clearTimeout(timer)
    }
  }, [moment, onMoment])

  const starting = moment === 'session' && !running
  const target = starting ? '[data-guide="start"] button' : '[data-current]'
  // The control or the block it speaks of, clear of the bar.
  useEffect(() => {
    if (moment === 'home') {
      return
    }
    // After the router has put a page just opened back at its top.
    const timer = setTimeout(
      () =>
        document.querySelector(target)?.scrollIntoView({
          block: 'center',
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        }),
      SCROLL_DELAY_MS,
    )
    return () => clearTimeout(timer)
  }, [moment, target])
  const words =
    moment === 'rest'
      ? 'today.guide.rest'
      : running
        ? 'today.guide.running'
        : 'today.guide.session'
  return (
    <>
      <GuideDot home={moment === 'home'} target={target} />
      {moment === 'home' ? null : (
        <GuideBar
          title={t(`${words}.title`)}
          text={t(`${words}.text`)}
          className="sticky bottom-3"
        >
          <Button
            variant={starting ? 'ghost' : 'default'}
            className={
              starting
                ? 'hover:bg-background/15 hover:text-background'
                : undefined
            }
            onClick={() => onMoment('home')}
          >
            {t(starting ? 'guide.later' : 'guide.ok')}
          </Button>
        </GuideBar>
      )}
    </>
  )
}
