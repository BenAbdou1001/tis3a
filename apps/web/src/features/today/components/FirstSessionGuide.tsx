import { useCallback } from 'react'
import { GuideLater } from '@/shared/components/common/GuideLater'
import { GuideStop } from '@/shared/components/common/GuideStop'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import type { FirstWeek } from '@/shared/stores/first-week-store'

interface FirstSessionGuideProps {
  moment: NonNullable<FirstWeek['today']>
  /** A timer is on: the first session has begun. */
  running: boolean
  onMoment: (moment: FirstWeek['today']) => void
}

/** The guide of the first day, on Today: the first session and its colour in the day, then the dot goes back into the logo. */
export function FirstSessionGuide({
  moment,
  running,
  onMoment,
}: FirstSessionGuideProps) {
  const starting = moment === 'session' && !running
  const words =
    moment === 'rest'
      ? 'today.guide.rest'
      : running
        ? 'today.guide.running'
        : 'today.guide.session'
  return (
    <GuideStop
      target={starting ? '[data-guide="start"] button' : '[data-current]'}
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
