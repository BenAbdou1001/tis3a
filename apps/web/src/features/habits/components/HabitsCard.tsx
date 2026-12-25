import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { Button } from '@/shared/components/ui/button'
import { useListMotion } from '@/shared/hooks/use-list-motion'
import { t } from '@/shared/i18n/t'
import type { HabitRow } from '../types'
import { HabitCheck } from './HabitCheck'
import { HabitEditorDialog } from './HabitEditorDialog'
import { HabitState } from '@/shared/components/common/HabitState'

/** Today's card "العادات": check them off, missed ones first (they still need a slot). Their streaks are in Insights. */
export function HabitsCard({ habits }: { habits: HabitRow[] }) {
  const [adding, setAdding] = useState(false)
  const rows = useListMotion<HTMLUListElement>()
  // A habit that begins tomorrow is not one of today's until it is done.
  const total = habits.filter((h) => h.status !== 'tomorrow').length
  const done = habits.filter(
    (h) => h.status === 'done' || h.status === 'late',
  ).length
  const ordered = [...habits].sort(
    (a, b) => Number(b.status === 'missed') - Number(a.status === 'missed'),
  )
  const add = (
    <Button
      variant="ghost"
      className="min-h-11"
      onClick={() => setAdding(true)}
    >
      <Plus aria-hidden="true" />
      {t('habits.card.add')}
    </Button>
  )

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="text-base font-medium">{t('habits.card.title')}</h2>
        {total > 0 ? (
          <span className="text-xs text-muted-foreground">
            {t('habits.card.count', { done, total })}
          </span>
        ) : null}
      </div>
      {habits.length === 0 ? (
        <EmptyState
          title={t('habits.card.empty')}
          description={t('habits.card.emptyDescription')}
          action={add}
        />
      ) : (
        // The same height limit as the notes beside it: both cards keep their size however many entries they hold.
        <ul
          ref={rows}
          className="relative m-0 flex max-h-49 list-none flex-col divide-y overflow-y-auto overscroll-contain p-0"
        >
          {ordered.map((habit) => (
            <li
              key={habit.id}
              className="flex min-h-14 shrink-0 items-center gap-1"
            >
              <HabitCheck habit={habit} />
              <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-2 gap-y-0.5 py-1">
                <span className="flex min-w-0 items-center gap-2">
                  <Dot swatch={habit.swatch} />
                  <span className="truncate text-sm font-medium">
                    {habit.name}
                  </span>
                </span>
                <HabitState habit={habit} />
              </span>
            </li>
          ))}
        </ul>
      )}
      {/* Takes what is left of the card beside taller ones, so a short list leaves no gap. */}
      {habits.length > 0 ? (
        <Button
          variant="ghost"
          className="h-auto min-h-11 flex-1 rounded-xl bg-background"
          onClick={() => setAdding(true)}
        >
          <Plus aria-hidden="true" />
          {t('habits.card.add')}
        </Button>
      ) : null}
      {adding ? <HabitEditorDialog onClose={() => setAdding(false)} /> : null}
    </section>
  )
}
