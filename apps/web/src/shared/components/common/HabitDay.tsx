import type { HabitWeekState, Swatch } from '@tis3a/contracts'
import { Check, X } from 'lucide-react'
import { t } from '@/shared/i18n/t'
import { weekdayName } from '@/shared/lib/date'
import { SWATCH_BG } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'

interface HabitDayProps {
  date: string
  state: HabitWeekState
  swatch: Swatch
}

const RING =
  'pointer-events-none relative flex size-6 items-center justify-center rounded-full'

/**
 * One day of a habit: done = filled ✓; late = filled ✓ with an amber corner dot (a second shape, so not by colour
 * alone); missed = ×; ahead and today = dashed; rest day and before the habit = an empty ring. Named for screen readers.
 */
export function HabitDay({ date, state, swatch }: HabitDayProps) {
  const label = t('week.habits.day', {
    day: weekdayName(date),
    state: t(`week.habits.states.${state}`),
  })
  return (
    <li title={label} data-state={state}>
      <span className="sr-only">{label}</span>
      {state === 'done' || state === 'late' ? (
        <span aria-hidden="true" className={cn(RING, SWATCH_BG[swatch])}>
          <Check
            aria-hidden="true"
            className="size-3.5 text-card"
            strokeWidth={3}
          />
          {state === 'late' ? (
            <span className="absolute -end-0.5 -top-0.5 size-2.5 rounded-full border-2 border-card bg-warning" />
          ) : null}
        </span>
      ) : state === 'missed' ? (
        <span
          aria-hidden="true"
          className={cn(RING, 'border border-border text-muted-foreground')}
        >
          <X aria-hidden="true" className="size-3.5" />
        </span>
      ) : state === 'ahead' || state === 'today' ? (
        <span
          aria-hidden="true"
          className={cn(
            RING,
            'border border-dashed',
            state === 'today' ? 'border-foreground' : 'border-muted-foreground',
          )}
        />
      ) : (
        <span
          aria-hidden="true"
          className={cn(
            RING,
            state === 'rest' ? 'bg-muted' : 'border border-border opacity-50',
          )}
        />
      )}
    </li>
  )
}
