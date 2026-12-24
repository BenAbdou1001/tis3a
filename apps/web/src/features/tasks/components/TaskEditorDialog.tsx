import { EmptyState } from '@/shared/components/common/EmptyState'
import { FormDialog } from '@/shared/components/common/FormDialog'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import { useTaskAreas } from '../api/queries'
import type { Task } from '../types'
import { TaskForm } from './TaskForm'

interface TaskEditorDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The task to edit; without it the dialog is quick add. */
  task?: Task
  /** Quick add only: the area picked at first (Week's "إضافة مهمة" on an area). */
  areaId?: string
  /** Quick add only: a task of the week's goal. */
  isGoal?: boolean
}

/** "مهمة جديدة" / "تعديل المهمة". Quick add opens it from the top bar; Week opens it on a task through the barrel. */
export function TaskEditorDialog({
  open,
  onOpenChange,
  task,
  areaId,
  isGoal,
}: TaskEditorDialogProps) {
  return open ? (
    <TaskEditor
      task={task}
      areaId={areaId}
      isGoal={isGoal}
      onClose={() => onOpenChange(false)}
    />
  ) : null
}

interface TaskEditorProps {
  task?: Task
  areaId?: string
  isGoal?: boolean
  onClose: () => void
}

function TaskEditor({ task, areaId, isGoal, onClose }: TaskEditorProps) {
  const areas = useTaskAreas()

  if (areas.isSuccess && areas.data.length > 0) {
    return (
      <TaskForm
        key={task?.id ?? 'new'}
        task={task}
        initialAreaId={areaId}
        initialGoal={isGoal}
        areas={areas.data}
        onClose={onClose}
      />
    )
  }
  return (
    <FormDialog
      title={task ? t('tasks.editor.editTitle') : t('tasks.editor.createTitle')}
      description={t('tasks.editor.description')}
      onOpenChange={(open) => (open ? undefined : onClose())}
    >
      {areas.isPending ? (
        <output
          className="flex flex-col gap-4"
          aria-busy="true"
          aria-label={t('common.pending')}
        >
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-11 w-full" />
        </output>
      ) : areas.isError ? (
        <div className="flex flex-col items-start gap-3" role="alert">
          <p className="text-sm">{errorMessage(areas.error)}</p>
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => void areas.refetch()}
          >
            {t('common.retry')}
          </Button>
        </div>
      ) : (
        <EmptyState
          title={t('tasks.editor.noAreasTitle')}
          description={t('tasks.editor.noAreasDescription')}
        />
      )}
    </FormDialog>
  )
}
