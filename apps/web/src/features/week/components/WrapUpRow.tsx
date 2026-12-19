import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { weekdayName } from '@/shared/lib/date'
import { addDays } from '@/shared/lib/week'
import type { WeekView } from '../types'

interface WrapUpRowProps {
  view: WeekView
}

/**
 * The week's closing action, last on the page. Current week: a quiet line before the last day, the primary button on
 * it. Next week without a plan: where it gets planned. Links only: opening the wrap-up changes nothing.
 */
export function WrapUpRow({ view }: WrapUpRowProps) {
  const isNext = !view.isCurrent && !view.isPast
  if (!view.isCurrent && !(isNext && !view.plan)) {
    return null
  }
  const isLastDay = view.isCurrent && view.elapsedDays === 7
  const text = isNext
    ? t('week.wrapUp.notPlanned')
    : isLastDay
      ? t('week.wrapUp.lastDay')
      : t('week.wrapUp.closes', {
          day: weekdayName(addDays(view.weekStart, 6)),
        })
  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-5 sm:p-6">
      <p className="text-sm text-muted-foreground">{text}</p>
      <Button
        asChild
        variant={isLastDay ? 'default' : 'ghost'}
        className="min-h-11"
      >
        <Link to="/wrapup">
          {isNext ? t('week.wrapUp.open') : t('week.wrapUp.action')}
          {isLastDay ? (
            <ArrowRight aria-hidden="true" className="rtl:rotate-180" />
          ) : null}
        </Link>
      </Button>
    </section>
  )
}
