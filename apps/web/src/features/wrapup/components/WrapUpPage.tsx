import type { ReactNode } from 'react'
import { useId, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { PlanCreateRequest, PlanDto } from '@tis3a/contracts'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { PageHeader } from '@/shared/components/common/PageHeader'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import { weekNumber } from '@/shared/lib/week'
import { toast } from '@/shared/stores/toast-store'
import { ApiError } from '@/shared/types'
import type { PlanFormValues } from '@/shared/types'
import { isCarryError, useSendReview } from '../api/mutations'
import { useRecap, useWrapUpWeek } from '../api/queries'
import { useWrapUpChoices, useWrapUpStore } from '../stores/wrapup-store'
import type { Recap, WrapUpStep } from '../types'
import { CarryStep } from './CarryStep'
import { RecapStep } from './RecapStep'
import { StepIndicator } from './StepIndicator'

/** What the route needs to render next week's plan form (plans feature). */
export interface NextWeekInput {
  weekStart: string
  /** Sends the plan inside the review. */
  send: (body: PlanCreateRequest) => Promise<PlanDto>
  onSaved: (plan: { weekStart: string }) => void
  /** The Back button, for the form's last line. */
  back: ReactNode
  /** A failed send the wrap-up shows on another step; the form does not repeat it. */
  isShownElsewhere: (error: unknown) => boolean
  /** The form's values from an earlier visit, and where each change goes. */
  draft: PlanFormValues | null
  onDraftChange: (values: PlanFormValues) => void
}

interface WrapUpPageProps {
  nextWeek: (input: NextWeekInput) => ReactNode
}

/** The wrap-up of the open week (last week while still open, else this one): recap, carry over, next week; then Today. */
export function WrapUpPage({ nextWeek }: WrapUpPageProps) {
  const week = useWrapUpWeek()
  const open = week.data && !week.data.done ? week.data : undefined
  const recap = useRecap(open?.weekStart)

  // Data first: a failed refetch (after a carry-over error) keeps the flow and what was typed in it.
  if (recap.data && open) {
    return (
      // Choices are kept per user and week: another account in this tab starts over.
      <WrapUpFlow
        storeKey={`${open.userId}:${recap.data.weekStart}`}
        recap={recap.data}
        nextWeekStart={open.nextWeekStart}
        nextWeek={nextWeek}
      />
    )
  }
  if (week.data?.done) {
    return (
      <EmptyState
        title={t('wrapup.done.title', { n: weekNumber(week.data.weekStart) })}
        description={t('wrapup.done.description', {
          next: weekNumber(week.data.nextWeekStart),
        })}
        action={
          <Button asChild className="min-h-11">
            <Link to="/today">{t('wrapup.empty.action')}</Link>
          </Button>
        }
      />
    )
  }
  const error = week.error ?? recap.error
  if (error) {
    if (
      error instanceof ApiError &&
      error.module === 'plans' &&
      error.statusCodeKey === 'notFound'
    ) {
      return (
        <EmptyState
          title={t('wrapup.empty.title')}
          description={t('wrapup.empty.description')}
          action={
            <Button asChild variant="outline" className="min-h-11">
              <Link to="/today">{t('wrapup.empty.action')}</Link>
            </Button>
          }
        />
      )
    }
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded-2xl border bg-card p-5 sm:p-6"
      >
        <p className="text-sm">{errorMessage(error)}</p>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => {
            week.retry()
            recap.retry()
          }}
        >
          {t('common.retry')}
        </Button>
      </div>
    )
  }
  {
    return (
      <output
        aria-busy="true"
        aria-label={t('common.pending')}
        className="mx-auto flex w-full max-w-[720px] flex-col gap-6"
      >
        <Skeleton className="h-14 w-64" />
        <Skeleton className="h-11 w-full rounded-full" />
        <Skeleton className="h-48 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </output>
    )
  }
}

const ORDER: readonly WrapUpStep[] = ['recap', 'carry', 'next']

// Shown on the recap step, never by the plan form.
const VERDICT_MISSING = new Error('verdict missing')

/** Errors another step shows: the plan form leaves them out. */
const isShownElsewhere = (error: unknown) =>
  error === VERDICT_MISSING || isCarryError(error)

function WrapUpFlow({
  storeKey,
  recap,
  nextWeekStart,
  nextWeek,
}: {
  storeKey: string
  recap: Recap
  nextWeekStart: string
  nextWeek: WrapUpPageProps['nextWeek']
}) {
  const { weekStart } = recap
  const choices = useWrapUpChoices(storeKey)
  const update = useWrapUpStore((state) => state.update)
  const reset = useWrapUpStore((state) => state.reset)
  const sendReview = useSendReview(weekStart)
  const navigate = useNavigate()
  const [verdictMissing, setVerdictMissing] = useState(false)
  const id = useId()
  const index = ORDER.indexOf(choices.step)

  // The button pressed is hidden by the step change: focus moves to the new step.
  const goTo = (step: WrapUpStep) => {
    flushSync(() => update(storeKey, { step }))
    document.getElementById(`${id}-${step}`)?.focus()
  }
  const handleNext = () => {
    if (choices.step === 'recap' && !choices.verdict) {
      setVerdictMissing(true)
      return
    }
    goTo(ORDER[index + 1] ?? 'next')
  }
  const handleBack = () => goTo(ORDER[index - 1] ?? 'recap')

  const send = async (nextPlan: PlanCreateRequest) => {
    const { verdict, dropped } = choices
    if (!verdict) {
      setVerdictMissing(true)
      goTo('recap')
      throw VERDICT_MISSING
    }
    update(storeKey, { carryFailed: false })
    const open = recap.carryOver.flatMap((group) =>
      group.tasks.map((task) => task.id),
    )
    try {
      return await sendReview({
        verdict,
        // A task picked as next week's goal task stays in the week even when unticked.
        carryTaskIds: open.filter(
          (id) => !dropped.includes(id) || nextPlan.goalTaskIds.includes(id),
        ),
        nextPlan,
      })
    } catch (error) {
      if (isCarryError(error)) {
        update(storeKey, { carryFailed: true })
        goTo('carry')
      }
      throw error
    }
  }
  const handleSaved = (plan: { weekStart: string }) => {
    toast(t('wrapup.ready', { n: weekNumber(plan.weekStart) }))
    // Reset once Today shows: resetting first would flash the recap step.
    void navigate({ to: '/today' }).then(reset)
  }

  const back = (
    <Button
      type="button"
      variant="outline"
      className="min-h-11"
      onClick={handleBack}
    >
      <ArrowLeft aria-hidden="true" className="rtl:rotate-180" />
      {t('wrapup.back')}
    </Button>
  )
  const stepProps = (step: WrapUpStep) => ({
    id: `${id}-${step}`,
    role: 'group',
    tabIndex: -1,
    hidden: choices.step !== step,
    'aria-label': t(`wrapup.steps.${step}`),
    className: 'flex flex-col gap-6 outline-none',
  })

  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-6">
      <PageHeader
        eyebrow={t('wrapup.eyebrow', { n: weekNumber(nextWeekStart) })}
        title={t('wrapup.title', { n: weekNumber(weekStart) })}
      />
      <StepIndicator steps={ORDER} current={choices.step} />

      {/* Every step stays mounted, so moving between them keeps what was typed. */}
      <div {...stepProps('recap')}>
        <RecapStep
          recap={recap}
          verdict={choices.verdict}
          onVerdictChange={(verdict) => update(storeKey, { verdict })}
          verdictMissing={verdictMissing}
        />
      </div>
      <div {...stepProps('carry')}>
        <CarryStep
          groups={recap.carryOver}
          dropped={choices.dropped}
          failed={choices.carryFailed}
          onCarryChange={(taskId, carried) =>
            update(storeKey, {
              carryFailed: false,
              dropped: carried
                ? choices.dropped.filter((id) => id !== taskId)
                : [...choices.dropped, taskId],
            })
          }
        />
      </div>
      <div {...stepProps('next')}>
        {nextWeek({
          weekStart: nextWeekStart,
          send,
          onSaved: handleSaved,
          back,
          isShownElsewhere,
          draft: choices.draft,
          onDraftChange: (draft) => update(storeKey, { draft }),
        })}
      </div>

      {choices.step === 'next' ? null : (
        <div className="flex flex-wrap justify-between gap-3">
          {choices.step === 'recap' ? <span /> : back}
          <Button type="button" className="min-h-11" onClick={handleNext}>
            {t('wrapup.next')}
            <ArrowRight aria-hidden="true" className="rtl:rotate-180" />
          </Button>
        </div>
      )}
    </div>
  )
}
