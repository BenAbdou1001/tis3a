import { useId } from 'react'
import { useForm, useStore } from '@tanstack/react-form'
import { Trash2 } from 'lucide-react'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { Dot } from '@/shared/components/common/Dot'
import { FormDialog } from '@/shared/components/common/FormDialog'
import { TextField } from '@/shared/components/common/TextField'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'
import { useDirtyGuard } from '@/shared/hooks/use-dirty-guard'
import { errorMessage, t } from '@/shared/i18n/t'
import { fieldError } from '@/shared/lib/field-error'
import { toast } from '@/shared/stores/toast-store'
import { toFormValues } from '../api/mappers'
import { useCreateTask, useDeleteTask, useUpdateTask } from '../api/mutations'
import { taskFormSchema } from '../lib/schema'
import type { Task, TaskArea } from '../types'
import { AreaSelect } from './AreaSelect'
import { SubCategorySelect } from './SubCategorySelect'
import { SwitchRow } from './SwitchRow'

interface TaskFormProps {
  /** Absent in quick add. */
  task?: Task
  /** Quick add: the area picked at first; else the first area. */
  initialAreaId?: string
  /** Quick add: counted in the week's goal from the start. */
  initialGoal?: boolean
  /** Never empty: the dialog shows its empty state instead. */
  areas: readonly TaskArea[]
  onClose: () => void
}

export function TaskForm({
  task,
  initialAreaId,
  initialGoal,
  areas,
  onClose,
}: TaskFormProps) {
  const notesId = useId()
  const create = useCreateTask()
  const update = useUpdateTask(task?.id ?? '')
  const remove = useDeleteTask()
  const save = task ? update : create
  const form = useForm({
    defaultValues: toFormValues(task, areas, initialAreaId, initialGoal),
    validators: { onChange: taskFormSchema },
    onSubmit: async ({ value }) => {
      try {
        await save.mutateAsync(value)
      } catch {
        // Shown from `save.error` above the form.
        return
      }
      const area = areas.find((entry) => entry.id === value.areaId)
      toast(
        task
          ? t('tasks.editor.saved')
          : t('tasks.editor.added', { area: area?.name ?? '' }),
      )
      onClose()
    },
  })
  const dirty = useStore(form.store, (state) => state.isDirty)
  const areaId = useStore(form.store, (state) => state.values.areaId)
  const area = areas.find((entry) => entry.id === areaId)
  const guard = useDirtyGuard(dirty, onClose)
  const failure = save.error ?? remove.error

  return (
    <>
      <FormDialog
        title={
          <>
            {area ? <Dot swatch={area.swatch} /> : null}
            {task ? t('tasks.editor.editTitle') : t('tasks.editor.createTitle')}
          </>
        }
        description={t('tasks.editor.description')}
        onOpenChange={guard.onOpenChange}
        contentProps={guard.contentProps}
      >
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            void form.handleSubmit()
          }}
        >
          {failure ? (
            <Alert variant="destructive">
              <AlertDescription>{errorMessage(failure)}</AlertDescription>
            </Alert>
          ) : null}
          {/* Enter in the title submits: a native single-line input inside the form. */}
          <form.Field name="title">
            {(field) => (
              <TextField
                label={t('tasks.editor.title')}
                placeholder={t('tasks.editor.titlePlaceholder')}
                autoComplete="off"
                maxLength={200}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
                error={fieldError(field)}
              />
            )}
          </form.Field>
          <form.Field name="notes">
            {(field) => (
              <div className="flex flex-col gap-2">
                <Label htmlFor={notesId}>{t('tasks.editor.notes')}</Label>
                <Textarea
                  id={notesId}
                  rows={3}
                  maxLength={2000}
                  placeholder={t('tasks.editor.notesPlaceholder')}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                />
              </div>
            )}
          </form.Field>
          <form.Field name="areaId">
            {(field) => (
              <AreaSelect
                label={t('tasks.editor.area')}
                value={field.state.value}
                areas={areas}
                onChange={(next) => {
                  field.handleChange(next)
                  // A sub-category always belongs to the task's area.
                  form.setFieldValue('subCategoryId', null)
                }}
              />
            )}
          </form.Field>
          {area && area.subCategories.length > 0 ? (
            <form.Field name="subCategoryId">
              {(field) => (
                <SubCategorySelect
                  key={area.id}
                  value={field.state.value}
                  area={area}
                  onChange={field.handleChange}
                />
              )}
            </form.Field>
          ) : null}
          <div className="flex flex-col">
            <form.Field name="thisWeek">
              {(field) => (
                <SwitchRow
                  label={t('tasks.editor.thisWeek')}
                  hint={t('tasks.editor.thisWeekHint')}
                  checked={field.state.value}
                  onCheckedChange={field.handleChange}
                />
              )}
            </form.Field>
            <form.Field name="isGoal">
              {(field) => (
                <SwitchRow
                  label={t('tasks.editor.isGoal')}
                  hint={t('tasks.editor.isGoalHint')}
                  checked={field.state.value}
                  onCheckedChange={field.handleChange}
                />
              )}
            </form.Field>
            {task ? (
              <form.Field name="done">
                {(field) => (
                  <Label className="flex min-h-11 cursor-pointer items-center gap-3 font-normal">
                    <Checkbox
                      checked={field.state.value}
                      onCheckedChange={(checked) =>
                        field.handleChange(checked === true)
                      }
                    />
                    {t('tasks.editor.done')}
                  </Label>
                )}
              </form.Field>
            ) : null}
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
            {task ? (
              <Button
                type="button"
                variant="ghost"
                className="min-h-11 text-destructive hover:text-destructive sm:me-auto"
                disabled={remove.isPending}
                onClick={() =>
                  remove.mutate(task, { onSuccess: () => onClose() })
                }
              >
                <Trash2 aria-hidden="true" />
                {t('tasks.editor.delete')}
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={guard.requestClose}
            >
              {t('common.cancel')}
            </Button>
            <form.Subscribe
              selector={(state) => [state.canSubmit, state.isSubmitting]}
            >
              {([canSubmit, isSubmitting]) => (
                <Button
                  type="submit"
                  className="min-h-11"
                  disabled={!canSubmit || isSubmitting}
                >
                  {isSubmitting
                    ? t('common.pending')
                    : task
                      ? t('tasks.editor.save')
                      : t('tasks.editor.create')}
                </Button>
              )}
            </form.Subscribe>
          </div>
        </form>
      </FormDialog>
      <ConfirmDialog {...guard.confirmProps} />
    </>
  )
}
