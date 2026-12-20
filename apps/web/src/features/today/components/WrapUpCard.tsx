import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { useWrapUpDue } from '../api/queries'

interface WrapUpCardProps {
  /** Today, `YYYY-MM-DD`. */
  date: string
}

/** The way into the wrap-up: on the week's last day until it is wrapped up, or while last week is still open. */
export function WrapUpCard({ date }: WrapUpCardProps) {
  const due = useWrapUpDue(date)
  if (!due) {
    return null
  }
  return (
    <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-primary/40 bg-card p-5 sm:p-6">
      <p className="min-w-44 flex-1 text-base font-medium">
        {due === 'lastWeek'
          ? t('today.wrapUp.overdue')
          : t('today.wrapUp.text')}
      </p>
      <Button asChild className="min-h-11">
        <Link to="/wrapup">
          {t('today.wrapUp.action')}
          <ArrowRight aria-hidden="true" className="rtl:rotate-180" />
        </Link>
      </Button>
    </section>
  )
}
