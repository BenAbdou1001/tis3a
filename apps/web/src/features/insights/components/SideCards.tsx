import { Dot } from '@/shared/components/common/Dot'
import { t } from '@/shared/i18n/t'
import { duration } from '@/shared/lib/date'
import { SWATCH_BG } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import type { Insights } from '../types'
import { InsightsCard, Muted } from './InsightsCard'

const pct = (part: number, whole: number) =>
  whole > 0 ? Math.round((part / whole) * 100) : 0

/** Up to four calm sentences; nothing at all when the API has none. */
export function Observations({ insights }: { insights: Insights }) {
  if (insights.sentences.length === 0) {
    return null
  }
  return (
    <InsightsCard title={t('insights.observations.title')}>
      <ul className="flex flex-col gap-3.5">
        {insights.sentences.map((sentence) => (
          <li
            key={sentence}
            className="border-s-2 border-border ps-3 text-sm leading-6"
          >
            {sentence}
          </li>
        ))}
      </ul>
    </InsightsCard>
  )
}

/** Each area's share of the focused time, as one stacked bar and a list. */
export function Distribution({ insights }: { insights: Insights }) {
  const total = insights.focus.minutes
  const used = insights.areas
    .filter((area) => area.loggedMinutes > 0)
    .sort((a, b) => b.loggedMinutes - a.loggedMinutes)
  const idle = insights.areas.filter((area) => area.loggedMinutes === 0)
  const share = (area: (typeof used)[number]) =>
    t('insights.distribution.share', {
      name: area.name,
      pct: pct(area.loggedMinutes, total),
    })
  return (
    <InsightsCard title={t('insights.distribution.title')}>
      {total === 0 ? (
        <Muted>{t('insights.noSessions')}</Muted>
      ) : (
        <>
          <p className="sr-only">
            {used.map(share).join(t('common.listSeparator'))}
          </p>
          <span aria-hidden="true" className="flex h-3.5 gap-0.5">
            {used.map((area) => (
              <span
                key={area.areaId}
                className={cn('h-full rounded-sm', SWATCH_BG[area.swatch])}
                style={{ inlineSize: `${(area.loggedMinutes / total) * 100}%` }}
              />
            ))}
          </span>
          <ul className="flex flex-col divide-y">
            {used.map((area) => (
              <li
                key={area.areaId}
                className="flex min-h-11 items-center gap-2 text-sm"
              >
                <Dot swatch={area.swatch} />
                <span className="min-w-0 flex-1 truncate font-medium">
                  {area.name}
                </span>
                <span className="tabular-nums">
                  {duration(area.loggedMinutes)}
                </span>
                <span className="w-10 text-end text-muted-foreground tabular-nums">
                  {t('insights.percent', {
                    pct: pct(area.loggedMinutes, total),
                  })}
                </span>
              </li>
            ))}
          </ul>
          {idle.length > 0 ? (
            <p className="border-t pt-2.5 text-xs text-muted-foreground">
              {t('insights.distribution.idle', {
                names: idle
                  .map((area) => area.name)
                  .join(t('common.listSeparator')),
              })}
            </p>
          ) : null}
        </>
      )}
    </InsightsCard>
  )
}

/** Each habit's rate over its days on record, with the on-time and late split. */
export function Habits({ insights }: { insights: Insights }) {
  return (
    <InsightsCard title={t('insights.habits.title')} grow>
      {insights.habits.length === 0 ? (
        <Muted>{t('insights.habits.none')}</Muted>
      ) : (
        <ul className="flex flex-col gap-3">
          {insights.habits.map((habit) => (
            <li key={habit.habitId} className="flex flex-col gap-0.5 text-sm">
              <div className="flex items-center gap-2">
                <Dot swatch={habit.swatch} />
                <span className="min-w-0 flex-1 truncate font-medium">
                  {habit.name}
                </span>
                <span className="tabular-nums">
                  {habit.ratePct === null
                    ? '—'
                    : t('insights.percent', { pct: habit.ratePct })}
                </span>
              </div>
              <span className="ps-4.5 text-xs text-muted-foreground tabular-nums">
                {habit.daysOnRecord === 0
                  ? t('insights.habits.none')
                  : t('insights.habits.split', {
                      onTime: habit.done - habit.late,
                      late: habit.late,
                    })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </InsightsCard>
  )
}

/** "How it's calculated": the rules in plain Arabic, folded by default. */
export function Method() {
  const items = [
    t('insights.method.focus'),
    t('insights.method.active'),
    t('insights.method.planned'),
    t('insights.method.periods'),
    t('insights.method.habits'),
    t('insights.method.compare'),
  ]
  return (
    <details className="rounded-2xl border bg-card p-5 text-card-foreground sm:p-6">
      <summary className="min-h-11 cursor-pointer content-center rounded-md text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
        {t('insights.method.title')}
      </summary>
      <ul className="mt-3 flex list-disc flex-col gap-1.5 ps-5 text-xs leading-5 text-muted-foreground">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </details>
  )
}
