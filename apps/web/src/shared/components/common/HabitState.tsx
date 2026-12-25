import { t } from '@/shared/i18n/t'
import { hm } from '@/shared/lib/date'
import type { HabitStatus } from '@tis3a/contracts'

/** Where a habit stands against its fixed time today. `quiet` (the agenda) leaves out an upcoming time it already shows. */
export function HabitState({
  habit,
  quiet,
}: {
  /** Today's status and window, minutes since local midnight. */
  habit: { status: HabitStatus; start: number; end: number }
  quiet?: boolean
}) {
  switch (habit.status) {
    case 'upcoming':
      return quiet ? null : (
        <span className="shrink-0 font-num text-xs text-muted-foreground">
          {hm(habit.start)}
        </span>
      )
    case 'tomorrow':
      return (
        <span className="shrink-0 text-xs text-muted-foreground">
          {t('habits.status.tomorrow')}
        </span>
      )
    case 'now':
      return (
        <span className="shrink-0 text-xs text-muted-foreground">
          {t('habits.status.now', { time: hm(habit.end) })}
        </span>
      )
    case 'done':
      return (
        <span className="shrink-0 text-xs text-muted-foreground">
          {t('habits.status.done')}
        </span>
      )
    case 'late':
      return (
        <span className="flex shrink-0 items-center gap-1.5 text-xs font-medium">
          <span aria-hidden="true" className="size-2 rounded-full bg-warning" />
          {t('habits.status.late')}
        </span>
      )
    case 'missed':
      return (
        <span className="text-xs font-medium text-warning">
          {t('habits.status.missed', { time: hm(habit.start) })}
        </span>
      )
  }
}
