import { useId } from 'react'
import type { Weekday } from '@tis3a/contracts'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import { t } from '@/shared/i18n/t'
import { weekStartOptions } from '@/shared/lib/week'
import { useSaveWeekStart } from '../api/mutations'

interface WeekStartSelectProps {
  value: Weekday
  /** `YYYY-MM-DD`: the week being planned. */
  weekStart: string
}

/** The day the user's weeks start on, asked while the first one is planned: its days follow at once. */
export function WeekStartSelect({ value, weekStart }: WeekStartSelectProps) {
  const id = useId()
  const save = useSaveWeekStart(weekStart)
  return (
    <div className="flex items-center gap-3">
      <label htmlFor={id} className="text-muted-foreground">
        {t('plans.calendar.weekStart')}
      </label>
      <Select
        value={String(value)}
        disabled={save.isPending}
        onValueChange={(day) => save.mutate(Number(day) as Weekday)}
      >
        <SelectTrigger
          id={id}
          className="rounded-full bg-background px-4 data-[size=default]:h-11"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {weekStartOptions().map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              className="min-h-11"
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
