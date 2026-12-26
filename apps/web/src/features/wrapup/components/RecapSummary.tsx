import { Dot } from '@/shared/components/common/Dot'
import { t } from '@/shared/i18n/t'
import { duration, weekdayName } from '@/shared/lib/date'
import { SWATCH_SOFT } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import { summaryOf } from '../lib/recap'
import type { Recap } from '../types'

const sentence = (recap: Recap) => {
  const summary = summaryOf(recap)
  switch (summary.kind) {
    case 'shift':
      return t('wrapup.summary.shift', {
        over: summary.over.name,
        under: summary.under.name,
      })
    case 'short':
      return t('wrapup.summary.short', {
        length: duration(recap.loggedMinutes),
        days: t('wrapup.inDays', { count: recap.days.length }),
      })
    default:
      return t(`wrapup.summary.${summary.kind}`)
  }
}

/** The week in one sentence, each area's hours against its plan, then the best day, the best time and a kept habit. */
export function RecapSummary({ recap }: { recap: Recap }) {
  const { areas, days, best, habit } = recap
  const bestDay = [...days].sort((a, b) => b.minutes - a.minutes)[0]
  const facts = [
    bestDay?.minutes
      ? {
          name: t('wrapup.facts.day'),
          value: weekdayName(bestDay.date),
          note: duration(bestDay.minutes),
        }
      : null,
    best
      ? {
          name: t('wrapup.facts.time'),
          value: t(`blocks.after_${best.prayer}`),
          note: duration(best.minutes),
        }
      : null,
    habit
      ? {
          name: habit.name,
          value: t('wrapup.days', { count: habit.done }),
          note: t('wrapup.of', { total: habit.total }),
        }
      : null,
  ].filter((fact) => fact !== null)
  return (
    <div className="flex flex-col gap-3">
      <h2 className="mb-2 text-xl leading-relaxed font-medium sm:text-2xl">
        {sentence(recap)}
      </h2>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {areas.map((area) => (
          <li
            key={area.id}
            className={cn(
              'flex min-h-18 flex-wrap items-center gap-x-3.5 rounded-[18px] px-4 py-2.5 sm:px-6 sm:text-lg',
              SWATCH_SOFT[area.swatch],
            )}
          >
            <Dot swatch={area.swatch} className="size-3" />
            <span className="min-w-0 flex-1 font-medium break-words">
              {area.name}
            </span>
            <span className="font-semibold tabular-nums">
              {duration(area.loggedMinutes)}
            </span>
            <span className="text-sm text-muted-foreground sm:text-base">
              {area.points
                ? t('wrapup.of', { total: duration(area.plannedMinutes) })
                : t('wrapup.outside')}
            </span>
          </li>
        ))}
      </ul>
      {facts.length ? (
        <dl className="m-0 mt-2 grid px-4 max-sm:divide-y sm:grid-cols-3 sm:gap-3 sm:px-6">
          {facts.map((fact) => (
            <div
              key={fact.name}
              className="flex items-baseline justify-between gap-3 max-sm:py-3 sm:flex-col sm:justify-start sm:gap-0.5"
            >
              <dt className="text-sm text-muted-foreground sm:text-[15px]">
                {fact.name}
              </dt>
              <dd className="m-0 flex flex-wrap items-baseline gap-x-2 text-end font-medium sm:flex-col sm:text-start sm:text-lg">
                {fact.value}
                <span className="text-sm font-normal text-muted-foreground sm:text-[15px]">
                  {fact.note}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </div>
  )
}
