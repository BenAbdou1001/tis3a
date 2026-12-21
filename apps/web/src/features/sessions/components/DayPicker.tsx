import { t } from '@/shared/i18n/t'
import { dayMonth, weekdayName } from '@/shared/lib/date'
import { addDays, weekLength } from '@/shared/lib/week'
import type { LogWeek } from '../types'
import { ChoiceChips } from './ChoiceChips'

interface DayPickerProps {
  week: LogWeek
  value: string
  onChange: (date: string) => void
}

/** The days of this week (7, fewer in the short week), first day at the start side; days still ahead are disabled. */
export function DayPicker({ week, value, onChange }: DayPickerProps) {
  const days = Array.from(
    { length: weekLength({ start: week.weekStart, end: week.weekEnd }) },
    (_, i) => addDays(week.weekStart, i),
  )
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-muted-foreground">
        {t('sessions.log.week', {
          from: dayMonth(week.weekStart),
          to: dayMonth(week.weekEnd),
        })}
      </p>
      <ChoiceChips
        label={t('sessions.log.day')}
        value={value}
        onValueChange={onChange}
        // Phones: 4 + 3 days, so each chip stays at least 44 px wide from 320 px (TR-04); one row of 7 from 640 px.
        className="grid w-full grid-cols-4 gap-1 sm:max-w-[392px] sm:grid-cols-7"
        itemClassName="h-13 min-w-11 flex-col gap-0.5 rounded-lg px-0 text-xs"
        options={days.map((date) => {
          const name = `${weekdayName(date)} ${dayMonth(date)}`
          return {
            value: date,
            disabled: date > week.today,
            // Today keeps a visible edge when another day is picked.
            className:
              date === week.today ? 'border-muted-foreground' : undefined,
            ariaLabel:
              date === week.today
                ? t('sessions.log.todayDay', { day: name })
                : date > week.today
                  ? t('sessions.log.ahead', { day: name })
                  : name,
            label: (
              <>
                <span className="text-xs text-muted-foreground">
                  {weekdayName(date)}
                </span>
                <span className="text-sm font-medium">
                  {Number(date.slice(8))}
                </span>
              </>
            ),
          }
        })}
      />
    </div>
  )
}
