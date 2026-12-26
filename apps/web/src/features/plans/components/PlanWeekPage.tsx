import { Navigate, useHydrated, useNavigate } from '@tanstack/react-router'
import { useCallback, useState } from 'react'
import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { errorMessage, t } from '@/shared/i18n/t'
import { dayRange } from '@/shared/lib/date'
import { addDays } from '@/shared/lib/week'
import { useFirstWeekStore } from '@/shared/stores/first-week-store'
import { toast } from '@/shared/stores/toast-store'
import type { PlanFormValues } from '../types'
import { planAreasOptions, planQueryOptions, usePlanWeek } from '../api/queries'
import { PlanForm } from './PlanForm'
import { PlanWeekSkeleton } from './PlanWeekSkeleton'

interface PlanWeekPageProps {
  /** The habits, near the end of the page (habits feature). */
  habits: (guided: boolean) => ReactNode
}

/** "خطّط أسبوعك": the plan of this week, made once the user is in the app; a planned week goes back to Week. */
export function PlanWeekPage({ habits }: PlanWeekPageProps) {
  const navigate = useNavigate()
  const isHydrated = useHydrated()
  const { owner, first, day, week, ...me } = usePlanWeek()
  const update = useFirstWeekStore((state) => state.update)
  const areas = useQuery(planAreasOptions())
  const plan = useQuery({
    ...planQueryOptions(week?.start ?? ''),
    enabled: Boolean(week),
  })

  // A plan that comes while the form is open is the one just saved: the page leaves for Today, not for Week.
  const [wasOpen, setWasOpen] = useState(false)
  if (plan.data === null && !wasOpen) {
    setWasOpen(true)
  }

  const keepDraft = useCallback(
    (values: PlanFormValues) => {
      if (owner) {
        update(owner, { values })
      }
    },
    [owner, update],
  )

  const failed = me.error ?? plan.error
  if (failed) {
    return (
      <Alert variant="destructive">
        <AlertDescription className="flex flex-col items-start gap-3 text-current">
          <span>{errorMessage(failed)}</span>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={() => void (me.error ? me.refetch() : plan.refetch())}
          >
            {t('common.retry')}
          </Button>
        </AlertDescription>
      </Alert>
    )
  }
  // This week is planned already (or there is no place yet): Week shows it, or Today asks for the place.
  if (week === null) {
    return <Navigate to="/today" replace />
  }
  if (plan.data) {
    return <Navigate to={wasOpen ? '/today' : '/week'} replace />
  }
  // The draft of a first week is in the browser: a form drawn on the server would start empty and save over it.
  if (!isHydrated || !owner || week === undefined || plan.data === undefined) {
    return <PlanWeekSkeleton />
  }

  // Someone with no area has never planned a week: the guide leads them, wherever they left it.
  const step = first.step ?? (areas.data?.length === 0 ? 1 : null)
  return (
    // As tall as the window under the top bar, so the bar of the form is at its bottom from the first step.
    <div className="flex min-h-[calc(100dvh-7.5rem)] flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="header-md text-foreground">{t('plans.page.title')}</h1>
        <p className="text-muted-foreground">
          {dayRange(week.start, week.end)}
        </p>
      </div>
      <PlanForm
        mode="first"
        weekStart={week.start}
        habits={habits(step !== null)}
        draft={step ? first.values : undefined}
        onDraftChange={step ? keepDraft : undefined}
        guide={
          step
            ? {
                step,
                onStep: (next) => update(owner, { step: next }),
                onLater: () => {
                  update(owner, { step, today: 'home' })
                  void navigate({ to: '/today', viewTransition: true })
                },
              }
            : undefined
        }
        onSaved={() => {
          if (step) {
            update(owner, {
              step: null,
              from: null,
              values: null,
              // Planned in the last evening of a week, the new one starts tomorrow.
              today: first.from === week.start ? 'rest' : 'session',
              evening: day,
              morning:
                day && first.from !== week.start
                  ? addDays(day, 1)
                  : (day ?? null),
              review: day,
              weekGuide: 'all',
            })
          } else {
            toast(t('plans.page.ready'))
          }
          void navigate({ to: '/today', viewTransition: Boolean(step) })
        }}
      />
    </div>
  )
}
