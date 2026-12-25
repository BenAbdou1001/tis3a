import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { dayMonth, weekdayName } from '@/shared/lib/date'

interface DayPickerProps {
  /** `YYYY-MM-DD`, in order. */
  days: readonly string[]
  today: string
  value: string
  onChange: (day: string) => void
}

/** The days of a week by name: one is chosen, and its day is shown under them. */
export function DayPicker({ days, today, value, onChange }: DayPickerProps) {
  return (
    <fieldset aria-label={t('common.days')} className="flex flex-wrap gap-2">
      {days.map((day) => (
        <Button
          key={day}
          type="button"
          variant="ghost"
          aria-pressed={day === value}
          aria-label={`${weekdayName(day)} ${dayMonth(day)}`}
          onClick={() => onChange(day)}
          className="h-11 rounded-full border-border bg-background px-3 aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:text-accent-foreground"
        >
          {day === today ? t('common.today') : weekdayName(day)}
        </Button>
      ))}
    </fieldset>
  )
}
