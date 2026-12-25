import { Plus } from 'lucide-react'
import { useState } from 'react'
import { RowsSkeleton } from '@/shared/components/common/RowsSkeleton'
import { Dot } from '@/shared/components/common/Dot'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { Button } from '@/shared/components/ui/button'
import { errorMessage, t } from '@/shared/i18n/t'
import { duration, hmRange } from '@/shared/lib/date'
import { useHabitsList } from '../api/queries'
import { HabitEditorDialog } from './HabitEditorDialog'
import { HabitIdeas } from './HabitIdeas'

interface HabitsSettingsListProps {
  /** Offer ready habits instead of an empty list (the first plan). */
  ideas?: boolean
}

/** The habits in Settings → مجالاتك وأسبوعك: each habit's block, length and time, with Edit, and "إضافة عادة". */
export function HabitsSettingsList({ ideas = false }: HabitsSettingsListProps) {
  const habits = useHabitsList()
  const [editing, setEditing] = useState<{ id?: string } | null>(null)
  const add = (
    <Button variant="ghost" className="min-h-11" onClick={() => setEditing({})}>
      <Plus aria-hidden="true" />
      {t('habits.card.add')}
    </Button>
  )

  return (
    <div className="flex flex-col gap-1">
      {habits.error ? (
        <div role="alert" className="flex flex-col items-start gap-2">
          <p className="text-sm text-destructive">
            {t('habits.settings.failed')} {errorMessage(habits.error)}
          </p>
          <Button
            type="button"
            variant="outline"
            className="h-11"
            onClick={() => void habits.refetch()}
          >
            {t('common.retry')}
          </Button>
        </div>
      ) : !habits.data ? (
        <output aria-busy="true" aria-label={t('common.pending')}>
          <RowsSkeleton />
        </output>
      ) : habits.data.length === 0 && !ideas ? (
        <EmptyState
          title={t('habits.card.empty')}
          description={t('habits.card.emptyDescription')}
          action={add}
        />
      ) : (
        <>
          <ul className="m-0 grid animate-in fade-in-0 list-none p-0 lg:grid-cols-2 lg:gap-x-16">
            {habits.data.map((habit) => (
              <li key={habit.id} className="flex min-h-14 items-center gap-3">
                <Dot swatch={habit.swatch} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm wrap-anywhere font-medium">
                    {habit.name}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {t('habits.settings.row', {
                      block: t(`blocks.${habit.block}`),
                      length: duration(habit.minutes),
                      range: hmRange(habit.start, habit.end),
                    })}
                  </span>
                </span>
                <Button
                  variant="ghost"
                  className="min-h-11"
                  aria-label={t('habits.card.open', { habit: habit.name })}
                  onClick={() => setEditing({ id: habit.id })}
                >
                  {t('habits.settings.edit')}
                </Button>
              </li>
            ))}
          </ul>
          {ideas ? (
            <HabitIdeas habits={habits.data} onOther={() => setEditing({})} />
          ) : (
            <div>{add}</div>
          )}
        </>
      )}
      {editing ? (
        <HabitEditorDialog
          habitId={editing.id}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </div>
  )
}
