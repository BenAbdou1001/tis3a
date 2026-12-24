import type { HabitWeekState, Swatch } from '@tis3a/contracts'
import { Check, Plus } from 'lucide-react'
import { useState } from 'react'
import { RowsSkeleton } from '@/shared/components/common/RowsSkeleton'
import { Button } from '@/shared/components/ui/button'
import { errorMessage, t } from '@/shared/i18n/t'
import { weekdayLetter, weekdayName } from '@/shared/lib/date'
import { SWATCH_BG, SWATCH_LINE } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import { useToggleHabit } from '../api/mutations'
import { useHabitsList } from '../api/queries'
import type { Habit } from '../types'
import { HabitEditorDialog } from './HabitEditorDialog'

const isKept = (state: HabitWeekState | undefined) =>
  state === 'done' || state === 'late'

/** Name, then seven days (under the name on the narrowest phones): the head and every row share these columns. */
const ROW =
  'grid grid-cols-7 items-center gap-x-1 min-[360px]:grid-cols-[minmax(0,1fr)_repeat(7,28px)] sm:grid-cols-[minmax(0,1fr)_repeat(7,40px)] sm:gap-x-0 xl:grid-cols-[minmax(0,1fr)_repeat(7,54px)]'

/** The habits of this week as chains: days kept in a row hold together, and today is ticked in place. */
export function HabitChains({ today }: { today: string }) {
  const habits = useHabitsList()
  // `undefined`: closed; `null`: a new habit; else the habit to edit.
  const [editing, setEditing] = useState<string | null>()
  const add = (
    <Button
      variant="ghost"
      className="-ms-3 min-h-11 text-primary"
      onClick={() => setEditing(null)}
    >
      <Plus aria-hidden="true" />
      {t('habits.card.add')}
    </Button>
  )
  return (
    <section
      aria-label={t('habits.card.title')}
      className="rounded-[24px] bg-card px-5 py-4 lg:px-10 lg:py-6"
    >
      {habits.data ? (
        habits.data.length > 0 ? (
          <div className="grid animate-in fade-in-0 grid-cols-1 gap-x-16 lg:grid-cols-2">
            <Days habit={habits.data[0]} today={today} />
            {habits.data.length > 1 ? (
              <Days
                habit={habits.data[0]}
                today={today}
                className="max-lg:hidden"
              />
            ) : (
              <span className="max-lg:hidden" />
            )}
            {habits.data.map((habit) => (
              <Chain
                key={habit.id}
                habit={habit}
                today={today}
                onEdit={() => setEditing(habit.id)}
              />
            ))}
            <div className="flex min-h-16 items-center border-t lg:min-h-20">
              {add}
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2">
            <p className="text-muted-foreground">
              {t('habits.card.weekEmpty')}
            </p>
            {add}
          </div>
        )
      ) : habits.error ? (
        <div role="alert" className="flex flex-col items-start gap-3 py-2">
          <p className="text-sm">{errorMessage(habits.error)}</p>
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => void habits.refetch()}
          >
            {t('common.retry')}
          </Button>
        </div>
      ) : (
        <output aria-busy="true" aria-label={t('common.pending')}>
          <RowsSkeleton
            className="lg:grid lg:grid-cols-2 lg:gap-x-16"
            rows={4}
          />
        </output>
      )}
      {editing === undefined ? null : (
        <HabitEditorDialog
          habitId={editing ?? undefined}
          onClose={() => setEditing(undefined)}
        />
      )}
    </section>
  )
}

/** The names of the days over a column of chains. Each day of a chain is named for screen readers. */
function Days({
  habit,
  today,
  className,
}: {
  habit: Habit | undefined
  today: string
  className?: string
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        ROW,
        'pb-2 text-center text-sm text-muted-foreground lg:text-xs',
        className,
      )}
    >
      <span className="max-[359px]:hidden" />
      {habit?.week.map(({ date }) => (
        <span
          key={date}
          className={cn(date === today && 'font-medium text-primary')}
        >
          <span className="xl:hidden">{weekdayLetter(date)}</span>
          <span className="max-xl:hidden">{weekdayName(date)}</span>
        </span>
      ))}
    </div>
  )
}

function Chain({
  habit,
  today,
  onEdit,
}: {
  habit: Habit
  today: string
  onEdit: () => void
}) {
  const toggle = useToggleHabit()
  return (
    <div className={cn(ROW, 'min-h-16 border-t lg:min-h-20')}>
      <button
        type="button"
        onClick={onEdit}
        aria-label={t('habits.card.open', { habit: habit.name })}
        className="flex min-h-11 min-w-0 flex-col justify-center max-[359px]:col-span-full max-[359px]:pt-2 rounded-lg pe-2 text-start hover:text-primary focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span className="line-clamp-2 leading-5 font-medium break-words">
          {habit.name}
        </span>
        <span className="text-sm text-muted-foreground">
          {t('habits.streaks.days', { count: habit.streak.current })}
        </span>
      </button>
      {habit.week.map(({ date, state }, index) => {
        const label = t('week.habits.day', {
          day: weekdayName(date),
          state: t(`week.habits.states.${state}`),
        })
        const joined = isKept(state) && isKept(habit.week[index + 1]?.state)
        return (
          <span
            key={date}
            className="relative flex h-11 items-center justify-center"
          >
            {joined ? (
              <span
                aria-hidden="true"
                className={cn(
                  'absolute start-1/2 h-2 w-[calc(100%+4px)] opacity-40 sm:w-full',
                  SWATCH_BG[habit.swatch],
                )}
              />
            ) : null}
            {date === today ? (
              <button
                type="button"
                aria-pressed={isKept(state)}
                aria-label={t('habits.card.markToday', { habit: habit.name })}
                disabled={toggle.isPending}
                onClick={() =>
                  toggle.mutate({ id: habit.id, done: !isKept(state) })
                }
                // The pseudo-element widens the hit area to 44 px.
                className="relative rounded-full after:absolute after:-inset-2 after:content-[''] hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <Mark state={state} swatch={habit.swatch} isToday />
              </button>
            ) : (
              <span title={label} className="relative">
                <span className="sr-only">{label}</span>
                <Mark state={state} swatch={habit.swatch} />
              </span>
            )}
          </span>
        )
      })}
    </div>
  )
}

/** Kept: full with a tick. Missed or rest: an empty ring. Today: a ring to tick. Ahead: a dot. */
function Mark({
  state,
  swatch,
  isToday = false,
}: {
  state: HabitWeekState
  swatch: Swatch
  isToday?: boolean
}) {
  if (!isToday && (state === 'ahead' || state === 'none')) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          'block size-2 rounded-full bg-muted-foreground/35',
          state === 'none' && 'opacity-40',
        )}
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex items-center justify-center rounded-full bg-card',
        isToday ? 'size-8' : 'size-6 sm:size-7.5',
        isKept(state)
          ? SWATCH_BG[swatch]
          : isToday
            ? 'border-2 border-primary'
            : ['border-2', SWATCH_LINE[swatch]],
      )}
    >
      {isKept(state) ? (
        <Check className="size-3.5 text-card" strokeWidth={3} />
      ) : null}
    </span>
  )
}
