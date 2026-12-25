import { useEffect } from 'react'
import { FOCUS_POINTS } from '@tis3a/contracts'
import { GuideBar } from '@/shared/components/common/GuideBar'
import { GuideDot } from '@/shared/components/common/GuideDot'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { prefersReducedMotion } from '@/shared/lib/motion'
import { GUIDE_STEPS, canGoOn } from '../lib/guide'
import type { GuideFacts } from '../lib/guide'

const SCROLL_DELAY_MS = 200
const NEXT = '[data-guide="next"]'

interface PlanGuideProps {
  /** From 1; past the last one the week is ready to start. */
  step: number
  facts: GuideFacts
  onNext: () => void
  onLater: () => void
  /** The form the last button sends. */
  formId: string
  sending: boolean
}

/** The guide of the first plan: one step of the real page at a time, in the bar that later says what is left to do. */
export function PlanGuide({
  step,
  facts,
  onNext,
  onLater,
  formId,
  sending,
}: PlanGuideProps) {
  const current = GUIDE_STEPS[step - 1]
  const ready = canGoOn(step, facts)

  // The part of the page the step is about, in the middle of what the bar leaves free; at the end, the whole plan.
  useEffect(() => {
    // After the router has put a page just opened back at its top.
    const timer = setTimeout(() => {
      const part = document.querySelector(`[data-guide-part~="${step}"]`)
      const bar = document.querySelector('[data-guide-bar]')
      const behavior = prefersReducedMotion() ? 'auto' : 'smooth'
      if (!part || !bar) {
        window.scrollTo({ top: 0, behavior })
        return
      }
      const box = part.getBoundingClientRect()
      const room = window.innerHeight - bar.getBoundingClientRect().height
      window.scrollBy({
        top: box.top - Math.max(16, (room - box.height) / 2),
        behavior,
      })
    }, SCROLL_DELAY_MS)
    return () => clearTimeout(timer)
  }, [step])

  // An earlier step undone since (an area removed, a point taken back) says so, instead of a button that does nothing.
  const undone =
    step > 1 && facts.unnamed
      ? t('plans.points.unnamed')
      : step > 2 && facts.total !== FOCUS_POINTS
        ? t('plans.bar.points', { count: FOCUS_POINTS - facts.total })
        : step > 3 && facts.goalShort
          ? t('plans.bar.goal')
          : null
  const words = `plans.guide.${current?.id ?? 'ready'}` as const
  return (
    <>
      <GuideDot
        target={current && (current.optional || !ready) ? current.target : NEXT}
      />
      <GuideBar
        step={step}
        total={GUIDE_STEPS.length}
        title={t(`${words}.title`)}
        text={undone ?? t(`${words}.text`)}
        className="sticky bottom-3 mt-auto"
      >
        {current ? (
          <>
            <Button
              type="button"
              variant="ghost"
              className="hover:bg-background/15 hover:text-background"
              onClick={onLater}
            >
              {t('guide.later')}
            </Button>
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
            {t(sending ? 'common.pending' : 'plans.form.startFirst')}
          </Button>
        )}
      </GuideBar>
    </>
  )
}
