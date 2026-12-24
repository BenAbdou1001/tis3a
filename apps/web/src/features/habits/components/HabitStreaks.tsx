import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { HabitDay } from '@/shared/components/common/HabitDay'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import { hm, hmRange } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { useHabitHistory, useHabitsList } from '../api/queries'
import { onTime } from '../lib/heatmap'
import type { Habit, HabitHistoryDay } from '../types'
import { HabitEditorDialog } from './HabitEditorDialog'
import { YearHeatmap } from './YearHeatmap'

/**
 * Every habit's progress, open on the page: streaks, the rest-day line, on time lately, this week and the last year.
 * Nothing without a habit: the page around it has its own empty state.
 */
export function HabitStreaks() {
  const habits = useHabitsList()
  if (habits.data?.length === 0) {
    return null
  }
  return (
    <section className="flex min-w-0 flex-col gap-4">
      <h2 className="text-base font-medium">{t('habits.streaks.title')}</h2>
      {habits.data ? (
        <ul className="m-0 grid list-none grid-cols-1 gap-6 p-0 lg:grid-cols-2">
          {habits.data.map((habit) => (
            <li
              key={habit.id}
              className="flex min-w-0 flex-col gap-5 rounded-2xl border bg-card p-5 sm:p-6"
            >
              <HabitStreak habit={habit} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-2xl border bg-card p-5 sm:p-6">
          {habits.error ? (
            <Failed error={habits.error} retry={habits.refetch} />
          ) : (
            <Pending />
          )}
        </div>
      )}
    </section>
  )
}

function HabitStreak({ habit }: { habit: Habit }) {
  const history = useHabitHistory(habit.id)
  const [editing, setEditing] = useState(false)
  return (
    <>
      <div className="flex flex-col gap-1">
        <h3 className="flex min-w-0 items-center gap-2 font-medium">
          <Dot swatch={habit.swatch} className="size-3" />
          <span className="min-w-0 break-words">{habit.name}</span>
        </h3>
        <p className="text-sm text-muted-foreground">
          {t('habits.streaks.subtitle', {
            block: t(`blocks.${habit.block}`),
            range: hmRange(habit.start, habit.end),
          })}
        </p>
      </div>
      {history.data ? (
        <Progress
          habit={habit}
          history={history.data}
          onEdit={() => setEditing(true)}
        />
      ) : history.error ? (
        <Failed error={history.error} retry={history.refetch} />
      ) : (
        <Pending />
      )}
      {editing ? (
        <HabitEditorDialog
          habitId={habit.id}
          onClose={() => setEditing(false)}
        />
      ) : null}
    </>
  )
}

function Failed({ error, retry }: { error: unknown; retry: () => unknown }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3">
      <p className="text-sm">
        {t('habits.streaks.failed')} {errorMessage(error)}
      </p>
      <Button
        variant="outline"
        className="min-h-11"
        onClick={() => void retry()}
      >
        {t('common.retry')}
      </Button>
    </div>
  )
}

function Pending() {
  return (
    <output
      aria-busy="true"
      aria-label={t('common.pending')}
      className="flex flex-col gap-4"
    >
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-6 w-56" />
      <Skeleton className="h-28 w-full" />
    </output>
  )
}

function Progress({
  habit,
  history,
  onEdit,
}: {
  habit: Habit
  history: HabitHistoryDay[]
  onEdit: () => void
}) {
  const lately = onTime(history)
  const recorded = history.some((day) => day.done)
  const stats = [
    {
      label: t('habits.streaks.current'),
      value: t('habits.streaks.days', { count: habit.streak.current }),
    },
    {
      label: t('habits.streaks.best'),
      value: t('habits.streaks.days', { count: habit.streak.best }),
    },
    {
      label: t('habits.streaks.consistency'),
      value: t('habits.streaks.percent', {
        value: Math.round(habit.streak.consistency * 100),
      }),
    },
  ]
  return (
    <div className="flex flex-col gap-5">
      {/* The current streak is the big figure (ui-brand: 32–40 px); best and consistency sit beside it. */}
      <dl className="grid grid-cols-2 items-end gap-3 sm:grid-cols-3">
        {stats.map((stat, index) => (
          <div
            key={stat.label}
            className={cn(
              'flex flex-col gap-1',
              index === 0 && 'col-span-2 sm:col-span-1',
            )}
          >
            <dt className="text-xs text-muted-foreground">{stat.label}</dt>
            <dd
              className={cn(
                'font-medium',
                index === 0 ? 'text-3xl' : 'text-lg',
              )}
            >
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>

      <section className="flex flex-col gap-2">
        <h4 className="text-sm font-medium">{t('habits.streaks.week')}</h4>
        <ul aria-label={t('habits.streaks.week')} className="flex gap-1.5">
          {habit.week.map((day) => (
            <HabitDay
              key={day.date}
              date={day.date}
              state={day.state}
              swatch={habit.swatch}
            />
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">{t('week.habits.key')}</p>
      </section>

      {lately ? (
        <p className="text-sm">
          {t('habits.streaks.onTime', {
            onTime: lately.onTime,
            count: lately.of,
          })}
        </p>
      ) : null}
      {habit.slipping ? (
        <div
          role="note"
          className="flex flex-wrap items-center gap-3 rounded-xl bg-warning/10 px-3 py-2"
        >
          <p className="min-w-0 flex-1 text-sm">
            {t('habits.streaks.slipping', {
              habit: habit.name,
              time: hm(habit.start),
            })}
          </p>
          <Button variant="outline" className="min-h-11" onClick={onEdit}>
            <Pencil aria-hidden="true" />
            {t('habits.streaks.edit')}
          </Button>
        </div>
      ) : null}

      <section className="flex flex-col gap-2">
        <h4 className="text-sm font-medium">{t('habits.streaks.year')}</h4>
        {recorded ? (
          <YearHeatmap
            history={history}
            weekStart={habit.week[0]?.date ?? history.at(-1)?.date ?? ''}
            swatch={habit.swatch}
            best={habit.streak.best}
          />
        ) : (
          <EmptyState title={t('habits.streaks.empty')} />
        )}
      </section>

      <p className="text-sm text-muted-foreground">
        <span
          className={cn(
            'font-medium',
            habit.streak.restDayUsedThisWeek
              ? 'text-foreground'
              : 'text-success',
          )}
        >
          {t(
            habit.streak.restDayUsedThisWeek
              ? 'habits.streaks.restUsed'
              : 'habits.streaks.restAvailable',
          )}
        </span>
        {' · '}
        {t('habits.streaks.restRule')}
      </p>

      {habit.slipping ? null : (
        <Button
          variant="ghost"
          className="min-h-11 self-start"
          onClick={onEdit}
        >
          <Pencil aria-hidden="true" />
          {t('habits.streaks.edit')}
        </Button>
      )}
    </div>
  )
}
