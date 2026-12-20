import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { FormDialog } from '@/shared/components/common/FormDialog'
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

interface HabitSheetProps {
  habitId: string
  onClose: () => void
}

/** A habit's progress: streaks, the rest-day line, on time lately, this week and the last year. Mount it to open it. */
export function HabitSheet({ habitId, onClose }: HabitSheetProps) {
  const habits = useHabitsList()
  const history = useHabitHistory(habitId)
  const [editing, setEditing] = useState(false)
  const habit = habits.data?.find((entry) => entry.id === habitId)
  const failed = habits.error ?? history.error

  if (editing) {
    return <HabitEditorDialog habitId={habitId} onClose={onClose} />
  }
  return (
    <FormDialog
      title={
        <>
          {habit ? <Dot swatch={habit.swatch} className="size-3" /> : null}
          {habit?.name ?? t('habits.card.title')}
        </>
      }
      description={t('habits.sheet.description')}
      onOpenChange={(open) => (open ? undefined : onClose())}
    >
      {/* `min-w-0`: the dialog is a grid, and the year's 53 columns must scroll inside it, not widen it. */}
      <div className="flex min-w-0 flex-col gap-5">
        {habit ? (
          <p className="-mt-3 text-sm text-muted-foreground">
            {t('habits.sheet.subtitle', {
              block: t(`blocks.${habit.block}`),
              range: hmRange(habit.start, habit.end),
            })}
          </p>
        ) : null}
        {failed || (habits.isSuccess && !habit) ? (
          <div role="alert" className="flex flex-col items-start gap-3">
            <p className="text-sm text-destructive">
              {failed
                ? `${t('habits.sheet.failed')} ${errorMessage(failed)}`
                : t('errors.habits.notFound')}
            </p>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => {
                void habits.refetch()
                void history.refetch()
              }}
            >
              {t('common.retry')}
            </Button>
          </div>
        ) : habit && history.data ? (
          <SheetBody
            habit={habit}
            history={history.data}
            onEdit={() => setEditing(true)}
          />
        ) : (
          <output
            aria-busy="true"
            aria-label={t('common.pending')}
            className="flex flex-col gap-4"
          >
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-6 w-56" />
            <Skeleton className="h-28 w-full" />
          </output>
        )}
        <Button
          variant="outline"
          className="min-h-11 self-end"
          onClick={onClose}
        >
          {t('habits.sheet.close')}
        </Button>
      </div>
    </FormDialog>
  )
}

function SheetBody({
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
      label: t('habits.sheet.current'),
      value: t('habits.sheet.days', { count: habit.streak.current }),
    },
    {
      label: t('habits.sheet.best'),
      value: t('habits.sheet.days', { count: habit.streak.best }),
    },
    {
      label: t('habits.sheet.consistency'),
      value: t('habits.sheet.percent', {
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
        <h3 className="text-sm font-medium">{t('habits.sheet.week')}</h3>
        <ul aria-label={t('habits.sheet.week')} className="flex gap-1.5">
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
          {t('habits.sheet.onTime', {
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
            {t('habits.sheet.slipping', {
              habit: habit.name,
              time: hm(habit.start),
            })}
          </p>
          <Button variant="outline" className="min-h-11" onClick={onEdit}>
            <Pencil aria-hidden="true" />
            {t('habits.sheet.edit')}
          </Button>
        </div>
      ) : null}

      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">{t('habits.sheet.year')}</h3>
        {recorded ? (
          <YearHeatmap
            history={history}
            weekStart={habit.week[0]?.date ?? history.at(-1)?.date ?? ''}
            swatch={habit.swatch}
            best={habit.streak.best}
          />
        ) : (
          <EmptyState title={t('habits.sheet.empty')} />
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
              ? 'habits.sheet.restUsed'
              : 'habits.sheet.restAvailable',
          )}
        </span>
        {' · '}
        {t('habits.sheet.restRule')}
      </p>

      {habit.slipping ? null : (
        <Button
          variant="ghost"
          className="min-h-11 self-start"
          onClick={onEdit}
        >
          <Pencil aria-hidden="true" />
          {t('habits.sheet.edit')}
        </Button>
      )}
    </div>
  )
}
