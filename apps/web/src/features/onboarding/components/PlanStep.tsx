import type { ReactNode } from 'react'
import { Link, Navigate, useNavigate } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { errorMessage, t } from '@/shared/i18n/t'
import { toast } from '@/shared/stores/toast-store'
import { useCompleteOnboarding } from '../api/mutations'
import { useCurrentWeekStart, useHasPlan } from '../api/queries'

/** The plan form, filled by the route from the plans feature: the week to plan, what to do once it is saved, and Back for its action row. */
export type PlanFormSlot = (props: {
  weekStart: string
  onSaved: () => void
  back: ReactNode
}) => ReactNode

function Failure({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <Alert variant="destructive">
      <AlertDescription className="flex flex-col items-start gap-3 text-current">
        <span>{errorMessage(error)}</span>
        <Button
          type="button"
          variant="outline"
          className="min-h-11"
          onClick={onRetry}
        >
          {t('common.retry')}
        </Button>
      </AlertDescription>
    </Alert>
  )
}

/** Step 3: the first week's plan; saving it finishes onboarding and opens Today. */
export function PlanStep({ planForm }: { planForm: PlanFormSlot }) {
  const navigate = useNavigate()
  const week = useCurrentWeekStart()
  const hasPlan = useHasPlan(week.data)
  const complete = useCompleteOnboarding()
  // Once finishing starts the form goes away: the plan is saved, saving it again would fail.
  const finishing = !complete.isIdle

  const finish = () => {
    complete.mutate(undefined, {
      onSuccess: () => {
        toast(t('onboarding.plan.ready'))
        void navigate({ to: '/today' })
      },
    })
  }

  const header = (
    <div className="flex flex-col gap-2">
      <h1 className="header-md text-foreground">
        {t('onboarding.plan.title')}
      </h1>
      <p className="paragraph-md max-w-prose text-muted-foreground">
        {t('onboarding.plan.description')}
      </p>
    </div>
  )

  const back = (
    <Button asChild variant="ghost" className="h-11 px-4">
      <Link to="/onboarding" search={{ step: 2 }}>
        <ArrowLeft aria-hidden="true" className="rtl:rotate-180" />
        {t('onboarding.plan.back')}
      </Link>
    </Button>
  )

  let body: ReactNode
  if (week.isError || hasPlan.isError) {
    body = week.isError ? (
      <Failure error={week.error} onRetry={() => void week.refetch()} />
    ) : (
      <Failure error={hasPlan.error} onRetry={() => void hasPlan.refetch()} />
    )
  } else if (week.data === null) {
    // No place saved yet: the week cannot be worked out before step 2.
    return <Navigate to="/onboarding" search={{ step: 2 }} replace />
  } else if (complete.isError) {
    body = <Failure error={complete.error} onRetry={finish} />
  } else if (
    week.data === undefined ||
    hasPlan.data === undefined ||
    finishing
  ) {
    body = <output className="sr-only">{t('common.pending')}</output>
  } else if (hasPlan.data) {
    // The plan was saved before a reload or a failed finish: only finishing is left.
    body = (
      <div className="flex flex-col items-start gap-3">
        <p className="paragraph-sm text-foreground">
          {t('onboarding.plan.saved')}
        </p>
        <Button type="button" className="h-11 px-6 text-base" onClick={finish}>
          {t('onboarding.plan.finish')}
        </Button>
      </div>
    )
  } else {
    return (
      <div className="flex flex-col gap-6">
        {header}
        {planForm({ weekStart: week.data, onSaved: finish, back })}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {header}
      {body}
      {finishing ? null : <div>{back}</div>}
    </div>
  )
}
