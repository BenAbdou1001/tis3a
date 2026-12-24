import type { Weekday } from '@tis3a/contracts'
import { useState } from 'react'
import { Button } from '@/shared/components/ui/button'
import { Calendar } from '@/shared/components/ui/calendar'
import { t } from '@/shared/i18n/t'
import { fullDate, monthYear, weekdayLetter } from '@/shared/lib/date'
import { getLocale } from '@/shared/lib/locale'
import { MAX_RANGE_DAYS, presetRanges, rangeText } from '../lib/range'
import type { InsightsRange } from '../types'

interface CustomRangeProps {
  /** The dates in view, chosen at first. */
  range: InsightsRange
  today: string
  weekStartDow: Weekday
  onApply: (range: InsightsRange) => void
}

const PRESETS = ['thisMonth', 'lastMonth', 'ramadan', 'start'] as const

// The calendar speaks in dates of this machine; the app in local days ("2026-12-09").
const toDate = (day: string) => new Date(`${day}T00:00`)
const toDay = (date: Date) =>
  new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
    .toISOString()
    .slice(0, 10)

/** Any two days up to today: a ready range, or a first and a last day on the calendar. */
export function CustomRange({
  range,
  today,
  weekStartDow,
  onApply,
}: CustomRangeProps) {
  const [chosen, setChosen] = useState<InsightsRange>(range)
  const [month, setMonth] = useState(toDate(range.to))
  const presets = presetRanges(today)
  return (
    <div className="flex flex-col gap-4.5 lg:flex-row lg:gap-7">
      <div className="flex flex-wrap gap-2 lg:w-37 lg:flex-col lg:gap-1">
        {PRESETS.map((name) => {
          const preset = presets[name]
          return (
            <Button
              key={name}
              variant="ghost"
              aria-pressed={
                preset.from === chosen.from && preset.to === chosen.to
              }
              className="min-h-11 rounded-full px-4 font-normal max-lg:bg-background lg:justify-start lg:rounded-xl aria-pressed:bg-accent aria-pressed:text-accent-foreground"
              onClick={() => {
                setChosen(preset)
                setMonth(toDate(preset.to))
              }}
            >
              {t(`insights.period.presets.${name}`)}
            </Button>
          )
        })}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <Calendar
          mode="range"
          required
          resetOnSelect
          dir={getLocale() === 'ar' ? 'rtl' : 'ltr'}
          className="w-full bg-transparent p-0 [--cell-size:--spacing(10)]"
          classNames={{
            range_start: 'rounded-s-md bg-accent',
            range_end: 'rounded-e-md bg-accent',
          }}
          // One day alone still waits for its last day: a full range would start again on the next click.
          selected={{
            from: toDate(chosen.from),
            to: chosen.from === chosen.to ? undefined : toDate(chosen.to),
          }}
          onSelect={({ from, to }) => {
            if (from) {
              setChosen({ from: toDay(from), to: toDay(to ?? from) })
            }
          }}
          month={month}
          onMonthChange={setMonth}
          endMonth={toDate(today)}
          disabled={{ after: toDate(today) }}
          max={MAX_RANGE_DAYS - 1}
          // DayPicker counts from Sunday, the API from Monday.
          weekStartsOn={((weekStartDow + 1) % 7) as Weekday}
          formatters={{
            formatCaption: (date) => monthYear(toDay(date)),
            formatWeekdayName: (date) => weekdayLetter(toDay(date)),
          }}
          labels={{
            labelPrevious: () => t('insights.period.previousMonth'),
            labelNext: () => t('insights.period.nextMonth'),
            labelGrid: (date) => monthYear(toDay(date)),
            labelDayButton: (date) => fullDate(toDay(date)),
          }}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p aria-live="polite">{rangeText(chosen)}</p>
          <Button className="min-h-11 px-5" onClick={() => onApply(chosen)}>
            {t('insights.period.apply')}
          </Button>
        </div>
      </div>
    </div>
  )
}
