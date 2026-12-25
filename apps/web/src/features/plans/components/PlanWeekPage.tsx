import { Navigate, useNavigate } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { errorMessage, t } from '@/shared/i18n/t'
import { dayRange } from '@/shared/lib/date'
import { toast } from '@/shared/stores/toast-store'
import { planQueryOptions, useCurrentWeek } from '../api/queries'
import { PlanForm } from './PlanForm'
import { PlanWeekSkeleton } from './PlanWeekSkeleton'

interface PlanWeekPageProps {
  /** The habits, near the end of the page (habits feature). */
  habits?: ReactNode
}

/** "خطّط أسبوعك": the plan of this week, made once the user is in the app; a planned week goes back to Week. */
export function PlanWeekPage({ habits }: PlanWeekPageProps) {
  const navigate = useNavigate()
  const week = useCurrentWeek()
  const plan = useQuery({
    ...planQueryOptions(week.data?.start ?? ''),
    enabled: Boolean(week.data),
  })

  const failed = week.error ?? plan.error
  if (failed) {
    return (
      <Alert variant="destructive">
        <AlertDescription className="flex flex-col items-start gap-3 text-current">
          <span>{errorMessage(failed)}</span>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={() => void (week.error ? week.refetch() : plan.refetch())}
          >
            {t('common.retry')}
          </Button>
        </AlertDescription>
      </Alert>
    )
  }
  // This week is planned already (or there is no place yet): Week shows it, or Today asks for the place.
  if (week.data === null) {
    return <Navigate to="/today" replace />
  }
  if (plan.data) {
    return <Navigate to="/week" replace />
  }
  if (week.data === undefined || plan.data === undefined) {
    return <PlanWeekSkeleton />
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="header-md text-foreground">{t('plans.page.title')}</h1>
        <p className="text-muted-foreground">
          {dayRange(week.data.start, week.data.end)}
        </p>
      </div>
      <PlanForm
        mode="first"
        weekStart={week.data.start}
        habits={habits}
        onSaved={() => {
          toast(t('plans.page.ready'))
          void navigate({ to: '/today' })
        }}
      />
    </div>
  )
}
