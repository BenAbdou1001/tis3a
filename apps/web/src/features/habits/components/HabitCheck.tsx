import { Checkbox } from '@/shared/components/ui/checkbox'
import { t } from '@/shared/i18n/t'
import { hm } from '@/shared/lib/date'
import { useToggleHabit } from '../api/mutations'
import type { HabitRow } from '../types'

const isDone = (habit: HabitRow) =>
  habit.status === 'done' || habit.status === 'late'

/** Today's check of a habit, and its undo from the same control (FR-04). A missed habit is still checkable: late. */
export function HabitCheck({
  habit,
  date,
}: {
  habit: HabitRow
  /** Yesterday, when it is checked while closing that day. */
  date?: string
}) {
  const toggle = useToggleHabit(date)
  return (
    <span className="flex size-11 shrink-0 items-center justify-center">
      {/* The pseudo-element widens the hit area to 44 px around the 20 px circle. */}
      <Checkbox
        className="relative size-5 rounded-full disabled:opacity-100 after:absolute after:-inset-3 after:content-['']"
        checked={toggle.isPending ? toggle.variables.done : isDone(habit)}
        disabled={toggle.isPending}
        onCheckedChange={(checked) =>
          toggle.mutate({ id: habit.id, done: checked === true })
        }
        aria-label={t('habits.check', {
          habit: habit.name,
          time: hm(habit.start),
        })}
      />
    </span>
  )
}
