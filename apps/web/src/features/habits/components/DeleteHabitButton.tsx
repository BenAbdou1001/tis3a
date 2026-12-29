import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { Button } from '@/shared/components/ui/button'
import { errorMessage, t } from '@/shared/i18n/t'
import { toast } from '@/shared/stores/toast-store'
import { useDeleteHabit } from '../api/mutations'
import type { Habit } from '../types'

/** "حذف العادة" in the editor: a confirmation, because the streak cannot be brought back. */
export function DeleteHabitButton({
  habit,
  onDeleted,
}: {
  habit: Habit
  onDeleted: () => void
}) {
  const [open, setOpen] = useState(false)
  const remove = useDeleteHabit(habit.id, () => {
    toast(t('habits.editor.deleted', { habit: habit.name }))
    setOpen(false)
    onDeleted()
  })

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        className="min-h-11 text-destructive hover:text-destructive sm:me-auto"
        onClick={() => {
          remove.reset()
          setOpen(true)
        }}
      >
        <Trash2 aria-hidden="true" />
        {t('habits.editor.delete')}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={t('habits.editor.deleteTitle', { habit: habit.name })}
        description={t('habits.editor.deleteDescription')}
        confirmLabel={t('habits.editor.deleteConfirm')}
        isPending={remove.isPending}
        error={remove.isError ? errorMessage(remove.error) : undefined}
        onConfirm={() => remove.mutate()}
        hold
      />
    </>
  )
}
