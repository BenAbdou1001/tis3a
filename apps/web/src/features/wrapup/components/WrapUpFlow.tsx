import type { ReactNode } from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { ArrowLeft, ArrowRight, Share2 } from 'lucide-react'
import type { PlanCreateRequest, PlanDto, Swatch } from '@tis3a/contracts'
import { PointsRing } from '@/shared/components/common/PointsRing'
import { Button } from '@/shared/components/ui/button'
import { useProgress } from '@/shared/hooks/use-progress'
import { useReplay } from '@/shared/hooks/use-replay'
import { t } from '@/shared/i18n/t'
import { dayRange, duration } from '@/shared/lib/date'
import { prefersReducedMotion } from '@/shared/lib/motion'
import { weekRing } from '@/shared/lib/ring'
import { cn } from '@/shared/lib/utils'
import type { PlanFormValues } from '@/shared/types'
import { isCarryError, useSendReview } from '../api/mutations'
import { useWrapUpChoices, useWrapUpStore } from '../stores/wrapup-store'
import type { LastRing, Recap, WrapUpStep, WrapUpWeek } from '../types'
import { CarryStep } from './CarryStep'
import { DayLine } from './DayLine'
import { GoalStep } from './GoalStep'
import { RecapSummary } from './RecapSummary'
import { ReviewGuide } from './ReviewGuide'
import { WeekFilm } from './WeekFilm'
import { WeekShareDialog } from './WeekShareDialog'

/** What the route needs to render next week's plan form (plans feature). */
export interface NextWeekInput {
  weekStart: string
  /** Sends the plan inside the review. */
  send: (body: PlanCreateRequest) => Promise<PlanDto>
  /** The Back button, for the form's last line. */
  back: ReactNode
  /** A failed send the wrap-up shows on another step; the form does not repeat it. */
  isShownElsewhere: (error: unknown) => boolean
  /** The form's values from an earlier visit, and where each change goes. */
  draft: PlanFormValues | null
  onDraftChange: (values: PlanFormValues) => void
  /** Minutes each area got in the week under review. */
  worked: Readonly<Record<string, number>>
  /** It had less than half its hours, for the days it had. */
  light: boolean
  /** The tasks that come along. */
  along: { id: string; title: string; swatch: Swatch }[]
  /** The guide of a first review goes on in the form, after `before` steps. */
  guide?: {
    step: number
    before: number
    onStep: (step: number) => void
    onLater: () => void
  }
}

interface WrapUpFlowProps {
  week: WrapUpWeek
  recap: Recap
  /** A first review, one step at a time; `isFirst`: the week is the user's first one. */
  guide: { isFirst: boolean } | null
  nextWeek: (input: NextWeekInput) => ReactNode
  /** The review is saved; the ring of the plan as it stood then. */
  onSent: (ring: LastRing | null) => void
}

/** The review of a week: its days fill the nine points (film), the recap, the goal, the open tasks; then the next plan. */
export function WrapUpFlow({
  week,
  recap,
  guide,
  nextWeek,
  onSent,
}: WrapUpFlowProps) {
  const { weekStart } = recap
  const storeKey = `${week.userId}:${weekStart}`
  const choices = useWrapUpChoices(storeKey)
  const update = useWrapUpStore((state) => state.update)
  const sendReview = useSendReview(weekStart)
  const navigate = useNavigate()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const [film, setFilm] = useState<'on' | 'landing' | 'over'>(
    choices.step || prefersReducedMotion() ? 'over' : 'on',
  )
  const step = choices.step ?? 'sum'
  const setStep = (next: WrapUpStep) => update(storeKey, { step: next })
  const [planStep, setPlanStep] = useState(1)
  const stepPage = useReplay<HTMLDivElement>(
    step,
    ['sum', 'goal', 'tasks'].indexOf(step),
  )
  const [day, setDay] = useState(() =>
    recap.days.reduce(
      (last, { note, minutes }, index) => (note || minutes ? index : last),
      0,
    ),
  )
  const [sharing, setSharing] = useState(false)
  /** The ring empties before its nine points are given again. */
  const [turning, setTurning] = useState(false)
  const emptied = useProgress(turning, 0.75, () => {
    setTurning(false)
    setStep('next')
  })
  const endFilm = useCallback(() => {
    setFilm('over')
    update(storeKey, { step: 'sum' })
  }, [storeKey, update])
  const landFilm = useCallback(() => setFilm('landing'), [])
  const isOver = film === 'over'
  const isPlanning = step === 'next'
  // The button pressed goes with its page: focus moves to the title of the new one.
  useEffect(() => {
    if (isOver) {
      window.scrollTo({ top: 0 })
      titleRef.current?.focus({ preventScroll: true })
    }
  }, [isOver, isPlanning])

  const { tasks } = recap
  const steps: Exclude<WrapUpStep, 'next'>[] =
    tasks.length || choices.carryFailed
      ? ['sum', 'goal', 'tasks']
      : ['sum', 'goal']
  const index = steps.findIndex((name) => name === step)
  const which = week.late ? 'last' : guide?.isFirst ? 'first' : 'now'
  const shown = recap.days[day]
  const later = () => void navigate({ to: '/today' })

  const send = async (nextPlan: PlanCreateRequest) => {
    const { verdict, dropped } = choices
    if (!verdict) {
      // The way to the plan opens with an answer.
      throw new Error('The review has no verdict')
    }
    update(storeKey, { carryFailed: false })
    try {
      const plan = await sendReview({
        verdict,
        // A task picked as next week's goal task stays in the week even when unticked.
        carryTaskIds: tasks
          .map(({ id }) => id)
          .filter(
            (id) => !dropped.includes(id) || nextPlan.goalTaskIds.includes(id),
          ),
        nextPlan,
      })
      const ring = document.querySelector<HTMLElement>('[data-ring]')
      onSent(
        ring && {
          node: ring.cloneNode(true) as HTMLElement,
          box: ring.getBoundingClientRect(),
        },
      )
      return plan
    } catch (error) {
      if (isCarryError(error)) {
        update(storeKey, { carryFailed: true })
        setStep(guide ? 'tasks' : 'sum')
      }
      throw error
    }
  }

  const goal = (
    <GoalStep
      goal={recap.goal}
      verdict={choices.verdict}
      onVerdict={(verdict) => update(storeKey, { verdict })}
    />
  )
  const carry = (
    <CarryStep
      tasks={tasks}
      dropped={choices.dropped}
      failed={choices.carryFailed}
      onDropped={(dropped) => update(storeKey, { carryFailed: false, dropped })}
    />
  )
  return (
    // As tall as the window under the top bar, so the bar of the guide is at its bottom from the first step.
    <div
      className={cn(
        'flex min-h-[calc(100dvh-7.5rem)] flex-col gap-6',
        film === 'on' && 'invisible',
      )}
    >
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1
            ref={titleRef}
            tabIndex={-1}
            className="header-md text-foreground outline-none"
          >
            {step === 'next'
              ? t(week.late ? 'wrapup.plan.late' : 'wrapup.plan.title')
              : t(`wrapup.title.${which}`)}
          </h1>
          <p className="text-muted-foreground">
            {step === 'next'
              ? dayRange(week.nextWeekStart, week.nextWeekEnd)
              : dayRange(
                  recap.days[0]?.date ?? weekStart,
                  recap.days.at(-1)?.date ?? weekStart,
                )}
          </p>
        </div>
        {step !== 'next' && recap.loggedMinutes ? (
          <Button
            type="button"
            variant="outline"
            className="min-h-11 bg-card"
            onClick={() => setSharing(true)}
          >
            <Share2 aria-hidden="true" />
            {t('close.share.share')}
          </Button>
        ) : null}
      </header>

      {step === 'next' ? (
        nextWeek({
          weekStart: week.nextWeekStart,
          send,
          back: (
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() => setStep('sum')}
            >
              <ArrowLeft aria-hidden="true" className="rtl:rotate-180" />
              {t('wrapup.back')}
            </Button>
          ),
          isShownElsewhere: isCarryError,
          draft: choices.draft,
          onDraftChange: (draft) => update(storeKey, { draft }),
          worked: Object.fromEntries(
            recap.areas.map(({ id, loggedMinutes }) => [id, loggedMinutes]),
          ),
          light:
            recap.loggedMinutes * 2 <
            (recap.plannedMinutes * recap.days.length) / 7,
          along: tasks
            .filter(({ id }) => !choices.dropped.includes(id))
            .map(({ id, title, area }) => ({ id, title, swatch: area.swatch })),
          guide: guide
            ? {
                step: planStep,
                before: steps.length,
                onStep: setPlanStep,
                onLater: later,
              }
            : undefined,
        })
      ) : (
        <section
          inert={turning}
          className="flex flex-col gap-8 rounded-[24px] bg-card p-5 lg:gap-10 lg:rounded-[28px] lg:p-10"
        >
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[324px_minmax(0,1fr)] lg:gap-16 xl:gap-20">
            <div
              className={cn(
                'mx-auto flex w-full max-w-90 flex-col items-center gap-3',
                // On phones the guide keeps what it speaks of above its bar.
                step !== 'sum' && 'max-sm:hidden',
              )}
            >
              <div data-recap-ring className="w-50 sm:w-75 lg:w-81">
                <PointsRing
                  points={weekRing(
                    recap.areas.map((area) => ({
                      ...area,
                      loggedMinutes: area.loggedMinutes * (1 - emptied),
                    })),
                  )}
                  label={t('wrapup.ring', {
                    done: duration(recap.loggedMinutes),
                    total: duration(recap.plannedMinutes),
                  })}
                  // Until the ring of the film stands in its place.
                  className={isOver ? undefined : 'invisible'}
                >
                  <span className="text-2xl font-semibold tabular-nums sm:text-3xl lg:text-4xl">
                    {duration(recap.loggedMinutes)}
                  </span>
                  <span className="text-sm text-muted-foreground sm:text-base">
                    {t('wrapup.of', { total: duration(recap.plannedMinutes) })}
                  </span>
                </PointsRing>
              </div>
              <DayLine days={recap.days} active={day} onPick={setDay} />
              {shown ? (
                <p
                  key={day}
                  aria-live="polite"
                  className="flex min-h-14 animate-in flex-col text-center fade-in-0"
                >
                  {shown.note ? (
                    <span className="hang-quotes break-words">
                      «{shown.note}»
                    </span>
                  ) : (
                    <span className="text-muted-foreground">
                      {t('wrapup.day.noNote')}
                    </span>
                  )}
                  <span className="text-sm text-muted-foreground">
                    {shown.minutes
                      ? duration(shown.minutes)
                      : t('wrapup.day.none')}
                  </span>
                </p>
              ) : null}
            </div>
            <div ref={stepPage} className="min-w-0">
              <div className={cn(turning && 'opacity-0 transition-opacity')}>
                {step === 'sum' ? <RecapSummary recap={recap} /> : null}
                {step === 'goal' ? goal : null}
                {step === 'tasks' ? carry : null}
              </div>
            </div>
          </div>
          {guide ? null : (
            <>
              <div
                className={cn(
                  'grid grid-cols-1 gap-10 border-t pt-8 lg:gap-16 lg:pt-10',
                  steps.length > 2 && 'lg:grid-cols-2',
                )}
              >
                {goal}
                {steps.length > 2 ? carry : null}
              </div>
              <Button
                type="button"
                disabled={!choices.verdict}
                className="min-h-12 self-end rounded-[14px] px-6 text-base max-sm:w-full"
                onClick={() => setTurning(true)}
              >
                {t(week.late ? 'wrapup.plan.late' : 'wrapup.plan.next')}
                <ArrowRight aria-hidden="true" className="rtl:rotate-180" />
              </Button>
            </>
          )}
        </section>
      )}

      {guide && isOver && step !== 'next' ? (
        <ReviewGuide
          step={step}
          number={index + 1}
          // Then the points and the goal of the plan.
          total={steps.length + 2}
          answered={choices.verdict !== null}
          onNext={() => {
            const next = steps[index + 1]
            if (next) {
              setStep(next)
            } else {
              setTurning(true)
            }
          }}
          onLater={later}
        />
      ) : null}
      {isOver ? null : (
        <WeekFilm
          recap={recap}
          title={t(`wrapup.film.${which}`)}
          fast={guide === null}
          onLand={landFilm}
          onEnd={endFilm}
        />
      )}
      {sharing ? (
        <WeekShareDialog
          weekStart={weekStart}
          onClose={() => setSharing(false)}
        />
      ) : null}
    </div>
  )
}
