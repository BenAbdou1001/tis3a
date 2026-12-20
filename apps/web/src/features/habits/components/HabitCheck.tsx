import { Check } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { t } from '@/shared/i18n/t'
import { hm } from '@/shared/lib/date'
import { useToggleHabit } from '../api/mutations'
import type { HabitRow } from '../types'

const isDone = (habit: HabitRow) =>
  habit.status === 'done' || habit.status === 'late'

/** Today's check of a habit, and its undo from the same control (FR-04). A missed habit is still checkable: late. */
export function HabitCheck({ habit }: { habit: HabitRow }) {
  const toggle = useToggleHabit()
  return (
    <span className="flex size-11 shrink-0 items-center justify-center">
      {/* The pseudo-element widens the hit area to 44 px around the 20 px circle. */}
      <Checkbox
        className="relative size-5 rounded-full after:absolute after:-inset-3 after:content-['']"
        checked={isDone(habit)}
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

/** "تمّت" on the focus panel during the habit's time: checks it off. */
export function HabitDoneButton({ habit }: { habit: HabitRow }) {
  const toggle = useToggleHabit()
  return (
    <Button
      className="min-h-11"
      disabled={toggle.isPending}
      onClick={() => toggle.mutate({ id: habit.id, done: true })}
    >
      <Check aria-hidden="true" />
      {t('habits.done')}
    </Button>
  )
}
