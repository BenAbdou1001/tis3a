import { Navigate, useNavigate } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import { toast } from '@/shared/stores/toast-store'
import { planQueryOptions, useCurrentWeekStart } from '../api/queries'
import { PlanForm } from './PlanForm'

/** "خطّط أسبوعك": the first plan of this week, made once the user is in the app; a planned week goes back to Week. */
export function PlanWeekPage() {
  const navigate = useNavigate()
  const week = useCurrentWeekStart()
  const plan = useQuery({
    ...planQueryOptions(week.data ?? ''),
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

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="header-md text-foreground">{t('plans.page.title')}</h1>
        <p className="paragraph-md max-w-prose text-muted-foreground">
          {t('plans.page.description')}
        </p>
      </div>
      {week.data === undefined || plan.data === undefined ? (
        <Skeleton className="h-96 w-full rounded-2xl" />
      ) : (
        <PlanForm
          mode="first"
          weekStart={week.data}
          onSaved={() => {
            toast(t('plans.page.ready'))
            void navigate({ to: '/today' })
          }}
        />
      )}
    </div>
  )
}
