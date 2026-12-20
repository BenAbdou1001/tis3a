import { PRAYER_PERIODS } from '@tis3a/contracts'
import { Dot } from '@/shared/components/common/Dot'
import { t } from '@/shared/i18n/t'
import { dayMonth, duration } from '@/shared/lib/date'
import { SWATCH_BG } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import type { Insights } from '../types'
import { InsightsCard, Muted } from './InsightsCard'

const width = (part: number, whole: number) =>
  `${whole > 0 ? Math.min(100, (part / whole) * 100) : 0}%`

/** Planned against logged minutes per area: a pale planned track, the logged bar over it. */
export function PlannedVsActual({ insights }: { insights: Insights }) {
  const rows = insights.areas.filter(
    (area) => area.plannedMinutes > 0 || area.loggedMinutes > 0,
  )
  const hasPlan = rows.some((area) => area.plannedMinutes > 0)
  const max = Math.max(
    1,
    ...rows.map((area) => Math.max(area.plannedMinutes, area.loggedMinutes)),
  )
  return (
    <InsightsCard title={t('insights.planned.title')}>
      {!hasPlan ? (
        <Muted>{t('insights.planned.noPlan')}</Muted>
      ) : (
        <>
          <p
            aria-hidden="true"
            className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"
          >
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-3.5 rounded-sm bg-muted-foreground/25" />
              {t('insights.planned.planned')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-3.5 rounded-sm bg-muted-foreground" />
              {t('insights.planned.logged')}
            </span>
          </p>
          <ul className="flex flex-col gap-3.5">
            {rows.map((area) => (
              <li key={area.areaId} className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-x-2 text-sm">
                  <Dot swatch={area.swatch} />
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {area.name}
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    {area.plannedMinutes > 0
                      ? t('insights.planned.row', {
                          logged: duration(area.loggedMinutes),
                          planned: duration(area.plannedMinutes),
                        })
                      : `${duration(area.loggedMinutes)} · ${t('insights.planned.notPlanned')}`}
                  </span>
                </div>
                <span aria-hidden="true" className="relative block h-3.5">
                  <span
                    className={cn(
                      'absolute inset-y-0 start-0 rounded-sm opacity-25',
                      SWATCH_BG[area.swatch],
                    )}
                    style={{ inlineSize: width(area.plannedMinutes, max) }}
                  />
                  <span
                    className={cn(
                      'absolute inset-y-[3px] start-0 rounded-sm',
                      SWATCH_BG[area.swatch],
                    )}
                    style={{ inlineSize: width(area.loggedMinutes, max) }}
                  />
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </InsightsCard>
  )
}

/** Minutes per prayer period, with the sessions started there and their average. */
export function WhenYouFocus({ insights }: { insights: Insights }) {
  const max = Math.max(1, ...insights.periods.map((p) => p.minutes))
  const byPeriod = new Map(insights.periods.map((p) => [p.period, p]))
  return (
    <InsightsCard title={t('insights.when.title')}>
      {insights.focus.sessions === 0 ? (
        <Muted>{t('insights.noSessions')}</Muted>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {PRAYER_PERIODS.map((key) => {
            const period = byPeriod.get(key) ?? {
              minutes: 0,
              sessions: 0,
              averageMinutes: 0,
            }
            return (
              <li
                key={key}
                className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1 text-sm sm:grid-cols-[9rem_minmax(0,1fr)_auto]"
              >
                <span className="text-muted-foreground">
                  {t(`insights.prayerPeriods.${key}`)}
                </span>
                <span
                  aria-hidden="true"
                  className="block h-2 overflow-hidden rounded-full bg-muted"
                >
                  <span
                    className="block h-full rounded-full bg-primary"
                    style={{ inlineSize: width(period.minutes, max) }}
                  />
                </span>
                <span className="col-span-2 text-xs text-muted-foreground tabular-nums sm:col-span-1">
                  {t('insights.when.row', {
                    minutes: duration(period.minutes),
                    count: period.sessions,
                    average: duration(period.averageMinutes),
                  })}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </InsightsCard>
  )
}

/** Focused minutes per day (up to 31 days) or per week, with a table for screen readers. */
export function Progress({ insights }: { insights: Insights }) {
  const weekly = insights.barUnit === 'week'
  const title = t(weekly ? 'insights.progress.week' : 'insights.progress.day')
  const max = Math.max(60, ...insights.bars.map((bar) => bar.minutes))
  const dense = insights.bars.length > 14
  return (
    <InsightsCard title={title} grow>
      <div
        aria-hidden="true"
        className={cn('flex h-36 items-end', dense ? 'gap-0.5' : 'gap-1.5')}
      >
        {insights.bars.map((bar) => (
          <span
            key={bar.start}
            title={t('insights.progress.bar', {
              day: dayMonth(bar.start),
              minutes: duration(bar.minutes),
            })}
            className={cn(
              'block min-w-0 flex-1 rounded-t-sm',
              bar.minutes > 0 ? 'bg-primary' : 'h-0.5 bg-border',
            )}
            style={
              bar.minutes > 0
                ? { blockSize: width(bar.minutes, max) }
                : undefined
            }
          />
        ))}
      </div>
      <div
        aria-hidden="true"
        className={cn(
          'flex text-xs text-muted-foreground',
          dense ? 'gap-0.5' : 'gap-1.5',
        )}
      >
        {insights.bars.map((bar, i) => (
          <span key={bar.start} className="min-w-0 flex-1 text-center">
            {!dense || i % 7 === 0 ? new Date(bar.start).getUTCDate() : ''}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>
          {insights.bars.map((bar) => (
            <tr key={bar.start}>
              <th scope="row">{dayMonth(bar.start)}</th>
              <td>{duration(bar.minutes)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </InsightsCard>
  )
}
