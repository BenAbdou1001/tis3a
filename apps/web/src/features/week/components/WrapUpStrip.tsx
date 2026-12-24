import { Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { duration } from '@/shared/lib/date'
import type { WeekView } from '../types'

interface WrapUpStripProps {
  view: WeekView
  /** Last week was never wrapped up: the wrap-up closes it first. */
  isOverdue: boolean
}

/** The way into the wrap-up: on the last day of the week, or while last week is still open. */
export function WrapUpStrip({ view, isOverdue }: WrapUpStripProps) {
  const reached = view.areas
    .filter(
      ({ points, loggedMinutes, plannedMinutes }) =>
        points > 0 && loggedMinutes >= plannedMinutes,
    )
    .map(({ name }) => name)
  return (
    <section className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5 rounded-[20px] bg-primary/8 px-5 py-6 sm:px-8 sm:py-7">
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="text-xl font-medium">
          {t(isOverdue ? 'week.wrapUp.overdueTitle' : 'week.wrapUp.title')}
        </h2>
        {isOverdue ? (
          <p>{t('week.wrapUp.overdueText')}</p>
        ) : (
          <p>
            {t('week.wrapUp.text', {
              done: duration(view.loggedMinutes),
              total: duration(view.targetMinutes),
            })}
            {reached.length > 0
              ? ` ${t('week.wrapUp.reached', {
                  areas: reached.join(t('common.listSeparator')),
                })}`
              : null}
          </p>
        )}
      </div>
      <Button
        asChild
        className="min-h-12 rounded-full px-6 text-base max-sm:w-full has-[>svg]:px-6"
      >
        <Link to="/wrapup">
          {t('week.wrapUp.action')}
          <ArrowLeft aria-hidden="true" className="ltr:rotate-180" />
        </Link>
      </Button>
    </section>
  )
}
