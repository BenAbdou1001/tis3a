import { useCallback } from 'react'
import { GuideLater } from '@/shared/components/common/GuideLater'
import { GuideStop } from '@/shared/components/common/GuideStop'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import type { FirstWeek } from '@/shared/stores/first-week-store'
import type { MorningMoment } from './MorningGuide'

interface FirstSessionGuideProps {
  moment: Exclude<FirstWeek['today'], MorningMoment | 'walk' | null>
  /** A timer is on: the first session has begun. */
  running: boolean
  /** The first week was wrapped up once the next had begun. */
  late: boolean
  onMoment: (moment: FirstWeek['today']) => void
}

/** The guide on Today between two moments: the first session and its colour in the day, a first review done; then the dot goes back into the logo. */
export function FirstSessionGuide({
  moment,
  running,
  late,
  onMoment,
}: FirstSessionGuideProps) {
  const starting = moment === 'session' && !running
  const words =
    moment === 'reviewed'
      ? late
        ? 'today.guide.reviewedLate'
        : 'today.guide.reviewed'
      : moment === 'rest'
        ? 'today.guide.rest'
        : running
          ? 'today.guide.running'
          : 'today.guide.session'
  return (
    <GuideStop
      target={
        starting
          ? '[data-guide="start"] button'
          : moment === 'reviewed'
            ? // The first of the two on the page: a week without sessions has no card.
              '[data-guide="week-done"], [data-current]'
            : '[data-current]'
      }
      title={t(`${words}.title`)}
      text={t(`${words}.text`)}
      home={moment === 'home'}
      onHome={useCallback(() => onMoment(null), [onMoment])}
    >
      {starting ? (
        <GuideLater onClick={() => onMoment('home')} />
      ) : (
        <Button onClick={() => onMoment('home')}>{t('guide.ok')}</Button>
      )}
    </GuideStop>
  )
}
