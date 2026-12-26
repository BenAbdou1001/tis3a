import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { createPortal } from 'react-dom'
import { GuideLater } from '@/shared/components/common/GuideLater'
import { GuideStop } from '@/shared/components/common/GuideStop'
import { WrapUpLink } from '@/shared/components/common/WrapUpLink'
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
    <section className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5 rounded-2xl border bg-card p-5 ring-1 ring-primary/35 sm:p-7">
      <div className="flex min-w-44 flex-1 flex-col gap-1">
        <h2 className="text-xl font-medium">
          {t(`today.wrapUp.${late}.title`)}
        </h2>
        <p className="text-muted-foreground">
          {t(`today.wrapUp.${late}.text`)}
        </p>
      </div>
      <WrapUpLink className="min-h-12 px-6 text-base max-sm:w-full has-[>svg]:px-6">
        {t('today.wrapUp.action')}
        <ArrowRight aria-hidden="true" className="rtl:rotate-180" />
      </WrapUpLink>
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
    </section>
  )
}
