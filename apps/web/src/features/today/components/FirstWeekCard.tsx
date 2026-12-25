import { Link } from '@tanstack/react-router'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'

interface FirstWeekCardProps {
  /** The step the user left at; 1 when nothing is done yet. */
  step: number
}

/** The way back to the first plan, for someone who chose to do it later. */
export function FirstWeekCard({ step }: FirstWeekCardProps) {
  const words = step > 1 ? 'today.firstWeek.open' : 'today.firstWeek.new'
  return (
    <section className="flex animate-in flex-wrap items-center gap-3 rounded-2xl border border-primary/40 bg-card p-5 fade-in-0 sm:p-6">
      <div className="min-w-44 flex-1">
        <h2 className="text-base font-medium">{t(`${words}.title`)}</h2>
        <p className="text-sm text-muted-foreground">
          {t(`${words}.text`, { step: Math.min(step, 5) })}
        </p>
      </div>
      <Button asChild className="min-h-11">
        <Link to="/plan" viewTransition>
          {t(`${words}.action`)}
        </Link>
      </Button>
    </section>
  )
}
