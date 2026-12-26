import { useEffect } from 'react'
import { FOCUS_POINTS } from '@tis3a/contracts'
import { GuideBar } from '@/shared/components/common/GuideBar'
import { GuideDot } from '@/shared/components/common/GuideDot'
import { GuideLater } from '@/shared/components/common/GuideLater'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { prefersReducedMotion } from '@/shared/lib/motion'
import { canGoOn } from '../lib/guide'
import type { GuideFacts, GuideStep } from '../lib/guide'

const SCROLL_DELAY_MS = 200
const NEXT = '[data-guide="next"]'

interface PlanGuideProps {
  steps: readonly GuideStep[]
  /** From 1; past the last one the week is ready to start. */
  step: number
  /** Steps taken before this page (the review). */
  before?: number
  /** Said once the week is ready, and the part of the page it is about: none, the top. */
  ready?: { title: string; text: string; part: number }
  facts: GuideFacts
  onNext: () => void
  onLater: () => void
  /** The form the last button sends. */
  formId: string
  sending: boolean
}

/** The guide of a plan: one step of the real page at a time, in the bar that later says what is left to do. */
export function PlanGuide({
  steps,
  step,
  before = 0,
  ready: end = {
    title: t('plans.guide.ready.title'),
    text: t('plans.guide.ready.text'),
    part: steps.length + 1,
  },
  facts,
  onNext,
  onLater,
  formId,
  sending,
}: PlanGuideProps) {
  const current = steps[step - 1]
  const part = current?.part ?? end.part
  const ready = canGoOn(part, facts)

  // The part of the page the step is about, in the middle of what the bar leaves free; at the end, the whole plan.
  useEffect(() => {
    // After the router has put a page just opened back at its top.
    const timer = setTimeout(() => {
      const place = document.querySelector(`[data-guide-part~="${part}"]`)
      const bar = document.querySelector('[data-guide-bar]')
      const behavior = prefersReducedMotion() ? 'auto' : 'smooth'
      if (!place || !bar) {
        window.scrollTo({ top: 0, behavior })
        return
      }
      const box = place.getBoundingClientRect()
      const room = window.innerHeight - bar.getBoundingClientRect().height
      window.scrollBy({
        top: box.top - Math.max(16, (room - box.height) / 2),
        behavior,
      })
    }, SCROLL_DELAY_MS)
    return () => clearTimeout(timer)
  }, [part])

  // An earlier step undone since (an area removed, a point taken back) says so, instead of a button that does nothing.
  const undone =
    part > 1 && facts.unnamed
      ? t('plans.points.unnamed')
      : (part > 2 || current?.optional) && facts.total !== FOCUS_POINTS
        ? t('plans.bar.points', { count: FOCUS_POINTS - facts.total })
        : part > 3 && facts.goalShort
          ? t('plans.bar.goal')
          : null
  const words = current
    ? {
        title: t(`plans.guide.${current.id}.title`),
        text: t(`plans.guide.${current.id}.text`),
      }
    : end
  return (
    <>
      <GuideDot
        target={current && (current.optional || !ready) ? current.target : NEXT}
      />
      <GuideBar
        step={before + step}
        total={before + steps.length}
        title={words.title}
        text={undone ?? words.text}
        className="sticky bottom-3 mt-auto"
      >
        {current ? (
          <>
            <GuideLater onClick={onLater} />
            {/* Not `disabled`: the focus stays on it from one step to the next. */}
            <Button
              type="button"
              data-guide="next"
              aria-disabled={!ready}
              className="aria-disabled:opacity-50"
              onClick={() => ready && onNext()}
            >
              {t('guide.next')}
            </Button>
          </>
        ) : (
          <Button
            type="submit"
            form={formId}
            data-guide="next"
            disabled={!ready || sending}
          >
            {t(sending ? 'common.pending' : 'plans.form.start')}
          </Button>
        )}
      </GuideBar>
    </>
  )
}
