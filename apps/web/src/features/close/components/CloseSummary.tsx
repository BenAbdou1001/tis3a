import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { t } from '@/shared/i18n/t'
import { duration, hm } from '@/shared/lib/date'
import type { CloseDay, CloseHabit, ClosePreview } from '../types'
import { DayGrid } from './DayGrid'

interface CloseSummaryProps {
  day: CloseDay
  preview: ClosePreview
  /** A habit's check (habits feature): an undone one can still be ticked here. */
  habitCheck: (habit: CloseHabit) => ReactNode
}

const isDone = (habit: CloseHabit) =>
  habit.status === 'done' || habit.status === 'late'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-xs font-normal text-muted-foreground">{title}</h3>
      {children}
    </section>
  )
}

/** What the close dialog shows of the day (FR-02): figures, the cell grid, habits, open tasks and tomorrow. */
export function CloseSummary({ day, preview, habitCheck }: CloseSummaryProps) {
  const areaName = (id: string | null) =>
    day.areas.find((area) => area.id === id)?.name
  const { streak, tomorrow } = preview
  const tomorrowRest = tomorrow
    ? [areaName(tomorrow.areaId), tomorrow.taskTitle].filter(Boolean)
    : []
  return (
    <div className="flex flex-col gap-4">
      <dl className="flex flex-wrap gap-x-7 gap-y-3">
        <div className="flex flex-col-reverse">
          <dt className="text-xs text-muted-foreground">
            {t('close.dialog.sessions')}
          </dt>
          <dd className="text-2xl font-medium">{preview.sessionCount}</dd>
        </div>
        <div className="flex flex-col-reverse">
          <dt className="text-xs text-muted-foreground">
            {t('close.dialog.focused')}
          </dt>
          <dd className="text-2xl font-medium">{duration(preview.minutes)}</dd>
        </div>
        <div className="flex flex-col-reverse">
          <dt className="text-xs text-muted-foreground">
            {streak
              ? t('close.dialog.streak', { habit: streak.habitName })
              : t('close.dialog.noStreak')}
          </dt>
          <dd className="text-2xl font-medium">
            {t('close.days', { count: streak?.days ?? 0 })}
          </dd>
        </div>
      </dl>
      <DayGrid cells={preview.cells} areas={day.areas} />
      <Section title={t('close.dialog.habits')}>
        {day.habits.length ? (
          <ul className="flex flex-wrap gap-2">
            {day.habits.map((habit) => (
              <li
                key={habit.id}
                className="flex min-h-11 items-center gap-1 rounded-full border pe-3 text-xs font-medium"
              >
                {isDone(habit) ? (
                  <span className="flex items-center gap-1.5 ps-3">
                    <Check aria-hidden="true" className="size-3" />
                    <span className="sr-only">
                      {t('close.dialog.habitDone', { habit: habit.name })}
                    </span>
                  </span>
                ) : (
                  habitCheck(habit)
                )}
                <Dot swatch={habit.swatch} />
                <span aria-hidden={isDone(habit) ? true : undefined}>
                  {habit.name}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            {t('close.dialog.noHabits')}
          </p>
        )}
      </Section>
      <Section title={t('close.dialog.unfinished')}>
        {preview.unfinishedTasks.length ? (
          <ul className="flex flex-col gap-1 text-sm">
            {preview.unfinishedTasks.map((task) => {
              const area = day.areas.find((entry) => entry.id === task.areaId)
              return (
                <li key={task.id} className="flex items-center gap-2">
                  {area ? <Dot swatch={area.swatch} /> : null}
                  {task.title}
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            {t('close.dialog.nothingLeft')}
          </p>
        )}
      </Section>
      {tomorrow ? (
        <p className="rounded-lg bg-background px-3 py-2.5 text-sm">
          {t('close.dialog.tomorrow')} {t(`blocks.${tomorrow.block}`)}{' '}
          <span className="font-num">{hm(tomorrow.start)}</span>
          {tomorrowRest.map((part) => ` · ${part}`).join('')}
        </p>
      ) : null}
    </div>
  )
}
