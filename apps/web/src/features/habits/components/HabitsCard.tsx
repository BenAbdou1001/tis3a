import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import type { HabitRow } from '../types'
import { HabitCheck } from './HabitCheck'
import { HabitEditorDialog } from './HabitEditorDialog'
import { HabitSheet } from './HabitSheet'
import { HabitState } from '@/shared/components/common/HabitState'

/** Today's side card "العادات": each habit with its check and its state, missed ones first (they still need a slot). */
export function HabitsCard({ habits }: { habits: HabitRow[] }) {
  // "إضافة عادة" opens the editor; a row opens the habit's sheet (W4.2), which leads to the editor.
  const [editing, setEditing] = useState<{ id?: string } | null>(null)
  const [sheet, setSheet] = useState<string | null>(null)
  const done = habits.filter(
    (h) => h.status === 'done' || h.status === 'late',
  ).length
  const ordered = [...habits].sort(
    (a, b) => Number(b.status === 'missed') - Number(a.status === 'missed'),
  )
  const add = (
    <Button variant="ghost" className="min-h-11" onClick={() => setEditing({})}>
      <Plus aria-hidden="true" />
      {t('habits.card.add')}
    </Button>
  )

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="text-base font-medium">{t('habits.card.title')}</h2>
        {habits.length > 0 ? (
          <span className="text-xs text-muted-foreground">
            {t('habits.card.count', { done, total: habits.length })}
          </span>
        ) : null}
        {habits.length > 0 ? <div className="ms-auto">{add}</div> : null}
      </div>
      {habits.length === 0 ? (
        <EmptyState
          title={t('habits.card.empty')}
          description={t('habits.card.emptyDescription')}
          action={add}
        />
      ) : (
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {ordered.map((habit) => (
            <li key={habit.id} className="flex min-h-11 items-center gap-1">
              <HabitCheck habit={habit} />
              <button
                type="button"
                onClick={() => setSheet(habit.id)}
                className="flex min-h-11 min-w-0 flex-1 flex-wrap items-center justify-between gap-x-2 gap-y-0.5 rounded-lg px-2 py-1 text-start hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Dot swatch={habit.swatch} />
                  <span className="truncate text-sm font-medium">
                    {habit.name}
                  </span>
                </span>
                <HabitState habit={habit} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {sheet ? (
        <HabitSheet habitId={sheet} onClose={() => setSheet(null)} />
      ) : null}
      {editing ? (
        <HabitEditorDialog
          habitId={editing.id}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </section>
  )
}
