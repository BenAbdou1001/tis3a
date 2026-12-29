import { useState } from 'react'
import { createPortal } from 'react-dom'
import { GuideLater } from '@/shared/components/common/GuideLater'
import { GuideStop } from '@/shared/components/common/GuideStop'
import { WrapUpBanner } from '@/shared/components/common/WrapUpBanner'
import { t } from '@/shared/i18n/t'
import {
  guideLaterFlag,
  hasSessionFlag,
  setSessionFlag,
} from '@/shared/lib/session-flags'

interface WrapUpCardProps {
  due: 'lastWeek' | 'thisWeek'
  /** The guide of a first review stands here first; `isFirst`: the week is the user's first one. */
  guide: { isFirst: boolean; slot: HTMLElement } | null
}

const LATER = guideLaterFlag('review')

/** The way into the wrap-up: on the week's last day until it is wrapped up, or while last week is still open. */
export function WrapUpCard({ due, guide }: WrapUpCardProps) {
  const late = due === 'lastWeek' ? 'late' : 'tonight'
  const [later, setLater] = useState<'home' | 'gone' | null>(null)
  return (
    <WrapUpBanner
      title={t(`today.wrapUp.${late}.title`)}
      text={t(`today.wrapUp.${late}.text`)}
    >
      {guide && later !== 'gone' && (later || !hasSessionFlag(LATER))
        ? createPortal(
            <GuideStop
              target='[data-guide="wrapup"]'
              title={t(`today.wrapUp.guide.${guide.isFirst ? late : 'title'}`)}
              text={t('today.wrapUp.guide.text')}
              home={later === 'home'}
              onHome={() => setLater('gone')}
            >
              <GuideLater
                onClick={() => {
                  setSessionFlag(LATER)
                  setLater('home')
                }}
              />
            </GuideStop>,
            guide.slot,
          )
        : null}
    </WrapUpBanner>
  )
}
