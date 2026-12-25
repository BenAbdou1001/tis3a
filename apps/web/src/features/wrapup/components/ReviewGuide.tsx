import { GuideBar } from '@/shared/components/common/GuideBar'
import { GuideDot } from '@/shared/components/common/GuideDot'
import { GuideLater } from '@/shared/components/common/GuideLater'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import type { WrapUpStep } from '../types'

const NEXT = '[data-guide="next"]'

interface ReviewGuideProps {
  step: Exclude<WrapUpStep, 'next'>
  /** From 1. */
  number: number
  total: number
  answered: boolean
  onNext: () => void
  onLater: () => void
}

/** The guide of a first review, up to the plan of the next week (the plan form has its own). */
export function ReviewGuide({
  step,
  number,
  total,
  answered,
  onNext,
  onLater,
}: ReviewGuideProps) {
  const ready = step !== 'goal' || answered
  return (
    <>
      <GuideDot
        reveal
        target={
          step === 'tasks'
            ? '[data-guide="tasks"] label'
            : ready
              ? NEXT
              : '[data-guide="verdict"]'
        }
      />
      <GuideBar
        step={number}
        total={total}
        title={t(`wrapup.guide.${step}.title`)}
        text={t(`wrapup.guide.${step}.text`)}
        className="sticky bottom-3 mt-auto"
      >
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
      </GuideBar>
    </>
  )
}
