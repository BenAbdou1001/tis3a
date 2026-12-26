import { Link } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import type { Block } from '@tis3a/contracts'
import { GuideLater } from '@/shared/components/common/GuideLater'
import { GuideStop } from '@/shared/components/common/GuideStop'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { hm } from '@/shared/lib/date'
import type { FirstWeek } from '@/shared/stores/first-week-store'
import { dayPlan } from '../lib/day'
import type { TodayArea, TodayPlace, TodayView } from '../types'

export type MorningMoment = Extract<
  FirstWeek['today'],
  'morning' | 'small' | 'back' | 'change' | 'tonight'
>

interface MorningGuideProps {
  moment: MorningMoment
  view: TodayView
  minute: number
  areas: TodayArea[]
  /** The first week begins today. */
  weekBegins: boolean
  /** The block whose panel is open. */
  opened: Block | null
  onMoment: (moment: FirstWeek['today']) => void
}

const never = () => {}

/** The guide after the first morning: begin the day, change a part of it, and where it ends. `key` it by its moment. */
export function MorningGuide({
  moment,
  view,
  minute,
  areas,
  weekBegins,
  opened,
  onMoment,
}: MorningGuideProps) {
  const named = dayPlan(view).flatMap((place) => {
    const area = areas.find(({ id }) => id === place.areaId)
    return area ? [{ ...place, area: area.name }] : []
  })
  const block = view.blocks.find((b) => b.start <= minute && minute < b.end)
  // An area keeps its block to the end, as the day shows it.
  const now =
    named.find(
      ({ start, minutes }) => start <= minute && minute < start + minutes,
    ) ?? named.find((place) => place.block === block?.name)
  const next = named.find(({ start }) => start > minute)
  // Named once: making it rest takes its area away.
  const [later] = useState(() =>
    named.find((place) => place.start > minute && place.block !== block?.name),
  )
  const isOpen = later !== undefined && opened === later.block
  const wasOpen = useRef(false)
  useEffect(() => {
    if (moment !== 'change') {
      return
    }
    if (isOpen) {
      wasOpen.current = true
    } else if (wasOpen.current) {
      onMoment('tonight')
    }
  }, [moment, isOpen, onMoment])

  const starts = moment !== 'change' && moment !== 'tonight'
  const after = moment === 'back' ? 'home' : later ? 'change' : 'tonight'
  const goHome = () => onMoment('home')

  if (starts && view.timer) {
    return (
      <GuideStop
        target="[data-current]"
        title={t('today.guide.began.title')}
        text={t('today.guide.began.text')}
        home={false}
        onHome={never}
      >
        <Button onClick={() => onMoment(after)}>
          {after === 'home' ? t('guide.ok') : t('guide.next')}
        </Button>
      </GuideStop>
    )
  }
  if (moment === 'back') {
    return (
      <GuideStop
        target='[data-guide="start"] button'
        title={t('today.guide.back.title')}
        text={t('today.guide.back.text')}
        home={false}
        onHome={never}
      >
        <GuideLater onClick={goHome} />
        <Button asChild onClick={goHome}>
          <Link to="/week" search={{ rebalance: true }}>
            {t('today.guide.back.action')}
          </Link>
        </Button>
      </GuideStop>
    )
  }
  if (starts && now) {
    const words = weekBegins ? 'week' : moment === 'small' ? 'small' : 'begin'
    return (
      <GuideStop
        target={`[data-area="${now.areaId}"] button`}
        title={t(`today.guide.${words}.title`, placeWords(now))}
        text={t(`today.guide.${words}.text`, placeWords(now))}
        home={false}
        onHome={never}
      >
        <GuideLater onClick={goHome} />
      </GuideStop>
    )
  }
  if (starts && next) {
    return (
      <GuideStop
        target="[data-now]"
        title={t(
          block?.type === 'rest'
            ? 'today.guide.pause.title'
            : 'today.guide.ahead.title',
          placeWords(next),
        )}
        text={t('today.guide.ahead.text', placeWords(next))}
        home={false}
        onHome={never}
      >
        <GuideLater onClick={goHome} />
        <Button onClick={() => onMoment(after)}>{t('guide.next')}</Button>
      </GuideStop>
    )
  }
  if (moment === 'change' && later) {
    return (
      <GuideStop
        target={`[data-block="${later.block}"]`}
        title={t(`today.guide.${isOpen ? 'changing' : 'change'}.title`)}
        text={t(
          `today.guide.${isOpen ? 'changing' : 'change'}.text`,
          placeWords(later),
        )}
        home={false}
        onHome={never}
      >
        {/* Closing the panel moves on: a press here would close it first. */}
        {isOpen ? null : <GuideLater onClick={goHome} />}
      </GuideStop>
    )
  }
  return (
    <GuideStop
      target='[data-prayer="isha"]'
      title={t('today.guide.tonight.title')}
      text={t('today.guide.tonight.text')}
      home={false}
      onHome={never}
    >
      <Button onClick={goHome}>{t('guide.ok')}</Button>
    </GuideStop>
  )
}

const placeWords = ({ area, block, start }: TodayPlace & { area: string }) => ({
  area,
  block: t(`blocks.${block}`),
  time: hm(start),
})
