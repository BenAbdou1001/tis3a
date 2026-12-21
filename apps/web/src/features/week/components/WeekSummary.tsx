import { t } from '@/shared/i18n/t'
import { duration } from '@/shared/lib/date'
import type { WeekView } from '../types'

interface WeekSummaryProps {
  view: WeekView
}

/**
 * "11 س من 19 س هدف التركيز" with its bar: a logged-hours target, not completion of every commitment. Then the
 * sessions and active days so far; future days never count as inactive.
 */
export function WeekSummary({ view }: WeekSummaryProps) {
  const pct =
    view.targetMinutes > 0
      ? Math.round((view.loggedMinutes / view.targetMinutes) * 100)
      : 0
  const ahead = view.days.length - view.elapsedDays
  const detail = [
    t('week.summary.sessions', { count: view.sessionsCount }),
    ...(view.elapsedDays > 0
      ? [
          t('week.summary.active', {
            count: view.elapsedDays,
            active: view.activeDays,
          }),
        ]
      : []),
    ...(ahead > 0 ? [t('week.summary.ahead', { count: ahead })] : []),
  ].join(' · ')
  return (
    <section className="flex flex-col gap-3 rounded-2xl border bg-card p-5 sm:p-6">
      <p className="text-[32px] leading-10 font-medium">
        {t('week.summary.hours', {
          done: duration(view.loggedMinutes),
          target: duration(view.targetMinutes),
        })}
      </p>
      <span
        aria-hidden="true"
        className="block h-2 overflow-hidden rounded-full bg-muted"
      >
        <span
          className="block h-full rounded-full bg-primary"
          style={{ inlineSize: `${Math.min(100, pct)}%` }}
        />
      </span>
      <p className="text-sm">{t('week.summary.share', { pct })}</p>
      <p className="text-sm text-muted-foreground">{detail}</p>
    </section>
  )
}
