import { useId, useState } from 'react'
import type { InsightsFocusDto } from '@tis3a/contracts'
import { PageHeader } from '@/shared/components/common/PageHeader'
import { Segmented } from '@/shared/components/common/Segmented'
import { Input } from '@/shared/components/ui/input'
import { t } from '@/shared/i18n/t'
import { dayMonth, duration } from '@/shared/lib/date'
import { addDays } from '@/shared/lib/week'
import { MAX_RANGE_DAYS, isTooLong } from '../lib/range'
import { INSIGHTS_PERIODS } from '../types'
import type { InsightsPeriod, InsightsRange, InsightsSearch } from '../types'

interface InsightsHeaderProps {
  search: InsightsSearch
  onSearchChange: (search: InsightsSearch) => void
  /** Known once the user's today has loaded. */
  range: InsightsRange | null
  today: string | undefined
}

/** Title, the period picker with its custom From–To, and the dates the period covers. */
export function InsightsHeader({
  search,
  onSearchChange,
  range,
  today,
}: InsightsHeaderProps) {
  const fromId = useId()
  const toId = useId()
  const errorId = useId()
  const period = search.period ?? 'week'
  // A pick past the limit never reaches the URL: the field keeps its last valid date and the message says why.
  const [rejected, setRejected] = useState(false)
  const tooLong = rejected || (range !== null && isTooLong(range))
  const pick = (next: InsightsRange) => {
    if (!next.from || !next.to) {
      return
    }
    setRejected(isTooLong(next))
    if (!isTooLong(next)) {
      onSearchChange({ period: 'custom', ...next })
    }
  }
  return (
    <div className="flex flex-col gap-3">
      <PageHeader
        title={t('insights.title')}
        description={
          range
            ? range.from === range.to
              ? dayMonth(range.from)
              : `${dayMonth(range.from)} – ${dayMonth(range.to)}`
            : undefined
        }
      />
      <div className="flex flex-wrap items-center gap-2">
        <Segmented<InsightsPeriod>
          label={t('insights.period.label')}
          value={period}
          onValueChange={(next) =>
            onSearchChange(
              next === 'custom' && range
                ? { period: next, from: range.from, to: range.to }
                : { period: next },
            )
          }
          options={INSIGHTS_PERIODS.map((value) => ({
            value,
            label: t(`insights.period.${value}`),
          }))}
          className="grid grid-cols-2 rounded-2xl sm:flex sm:w-auto sm:rounded-full"
        />
        {period === 'custom' && range ? (
          <div className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
            <label htmlFor={fromId}>{t('insights.period.from')}</label>
            <Input
              id={fromId}
              type="date"
              className="min-h-11 w-auto"
              value={range.from}
              min={addDays(range.to, -(MAX_RANGE_DAYS - 1))}
              max={range.to}
              aria-invalid={tooLong || undefined}
              aria-describedby={tooLong ? errorId : undefined}
              onChange={(event) =>
                pick({ from: event.target.value, to: range.to })
              }
            />
            <label htmlFor={toId}>{t('insights.period.to')}</label>
            <Input
              id={toId}
              type="date"
              className="min-h-11 w-auto"
              value={range.to}
              min={range.from}
              max={today}
              aria-invalid={tooLong || undefined}
              aria-describedby={tooLong ? errorId : undefined}
              onChange={(event) =>
                pick({ from: range.from, to: event.target.value })
              }
            />
          </div>
        ) : null}
      </div>
      {tooLong ? (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {t('insights.period.tooLong', { max: MAX_RANGE_DAYS })}
        </p>
      ) : null}
    </div>
  )
}

const signed = (delta: number, format: (n: number) => string) =>
  `${delta >= 0 ? '+' : '−'}${format(Math.abs(delta))}`

interface StatProps {
  label: string
  value: string
  /** "+1 س 20 د مقارنة بالفترة السابقة", only when the previous period is comparable. */
  delta?: string
}

function Stat({ label, value, delta }: StatProps) {
  return (
    <div className="flex min-w-0 flex-col">
      <dt className="order-2 text-xs text-muted-foreground">{label}</dt>
      <dd className="order-1 text-[32px] leading-10 font-medium tabular-nums sm:text-[40px] sm:leading-12">
        {value}
      </dd>
      {delta ? (
        <dd className="order-3 text-xs text-muted-foreground tabular-nums">
          {delta}
        </dd>
      ) : null}
    </div>
  )
}

/** Focus time, sessions, active days and the average session, each compared with the previous period when it is comparable. */
export function Overview({
  focus,
  previous,
}: {
  focus: InsightsFocusDto
  previous: InsightsFocusDto | null
}) {
  const vs = (now: number, before: number, format: (n: number) => string) =>
    previous
      ? t('insights.stats.vsPrevious', {
          delta: signed(now - before, format),
        })
      : undefined
  return (
    <section aria-label={t('insights.stats.label')}>
      <dl className="grid grid-cols-2 gap-x-10 gap-y-4 sm:flex sm:flex-wrap">
        <Stat
          label={t('insights.stats.focus')}
          value={duration(focus.minutes)}
          delta={vs(focus.minutes, previous?.minutes ?? 0, duration)}
        />
        <Stat
          label={t('insights.stats.sessions')}
          value={String(focus.sessions)}
          delta={vs(focus.sessions, previous?.sessions ?? 0, String)}
        />
        <Stat
          label={t('insights.stats.activeDays')}
          value={String(focus.activeDays)}
          delta={vs(focus.activeDays, previous?.activeDays ?? 0, String)}
        />
        <Stat
          label={t('insights.stats.average')}
          value={focus.sessions > 0 ? duration(focus.averageMinutes) : '—'}
          delta={vs(
            focus.averageMinutes,
            previous?.averageMinutes ?? 0,
            duration,
          )}
        />
      </dl>
    </section>
  )
}
