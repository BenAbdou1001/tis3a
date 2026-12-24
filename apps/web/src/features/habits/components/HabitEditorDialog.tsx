import { HABIT_MINUTES } from '@tis3a/contracts'
import type { HabitMinutes } from '@tis3a/contracts'
import { useForm, useStore } from '@tanstack/react-form'
import { useId } from 'react'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { Dot } from '@/shared/components/common/Dot'
import { FormDialog } from '@/shared/components/common/FormDialog'
import { Segmented } from '@/shared/components/common/Segmented'
import { SwatchPicker } from '@/shared/components/common/SwatchPicker'
import { TextField } from '@/shared/components/common/TextField'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { Label } from '@/shared/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { useDirtyGuard } from '@/shared/hooks/use-dirty-guard'
import { errorMessage, t } from '@/shared/i18n/t'
import { hmRange } from '@/shared/lib/date'
import { fieldError } from '@/shared/lib/field-error'
import { toast } from '@/shared/stores/toast-store'
import { useSaveHabit } from '../api/mutations'
import { useHabitBlocks, useHabitsList } from '../api/queries'
import { habitFormSchema } from '../lib/schema'
import { habitWindow } from '../lib/window'
import type { Habit, HabitBlock, HabitFormValues } from '../types'
import { DeleteHabitButton } from './DeleteHabitButton'

interface HabitEditorDialogProps {
  /** The habit to edit; without it the dialog creates one. */
  habitId?: string
  onClose: () => void
}

const NEW_HABIT: HabitFormValues = {
  name: '',
  swatch: 'violet',
  block: 'after_fajr',
  minutes: 30,
}

/** "وقت {habit}" / "عادة جديدة": name, colour, block (with today's time) and length. Mount it to open it. */
export function HabitEditorDialog({
  habitId,
  onClose,
}: HabitEditorDialogProps) {
  const habits = useHabitsList()
  const blocks = useHabitBlocks()
  const habit = habits.data?.find((entry) => entry.id === habitId)
  const ready = blocks.data && (!habitId || habit)

  if (ready) {
    return <HabitForm habit={habit} blocks={blocks.data} onClose={onClose} />
  }
  const failed = blocks.error ?? habits.error
  return (
    <FormDialog
      title={
        habit || !habitId
          ? t('habits.editor.createTitle')
          : t('habits.editor.pendingTitle')
      }
      description={t('habits.editor.description')}
      onOpenChange={(open) => (open ? undefined : onClose())}
    >
      {failed || (habitId && habits.isSuccess) ? (
        <div className="flex flex-col items-start gap-3" role="alert">
          <p className="text-sm text-destructive">
            {failed
              ? `${t('habits.editor.blocksFailed')} ${errorMessage(failed)}`
              : t('errors.habits.notFound')}
          </p>
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => {
              void blocks.refetch()
              void habits.refetch()
            }}
          >
            {t('common.retry')}
          </Button>
        </div>
      ) : (
        <output
          className="flex flex-col gap-4"
          aria-busy="true"
          aria-label={t('common.pending')}
        >
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-3/4" />
          <Skeleton className="h-11 w-full" />
        </output>
      )}
    </FormDialog>
  )
}

interface HabitFormProps {
  habit?: Habit
  blocks: HabitBlock[]
  onClose: () => void
}

function HabitForm({ habit, blocks, onClose }: HabitFormProps) {
  const save = useSaveHabit(habit?.id)
  const blockId = useId()
  const form = useForm({
    defaultValues: habit
      ? {
          name: habit.name,
          swatch: habit.swatch,
          block: habit.block,
          minutes: habit.minutes,
        }
      : NEW_HABIT,
    validators: { onChange: habitFormSchema },
    onSubmit: async ({ value }) => {
      let saved
      try {
        saved = await save.mutateAsync(value)
      } catch {
        // Shown from `save.error` above the form.
        return
      }
      toast(t('habits.editor.saved', { habit: saved.name }))
      onClose()
    },
  })
  const dirty = useStore(form.store, (state) => state.isDirty)
  const values = useStore(form.store, (state) => state.values)
  const guard = useDirtyGuard(dirty, onClose)
  const chosen = blocks.find((b) => b.name === values.block)
  const preview = chosen ? habitWindow(chosen, values.minutes) : null

  return (
    <>
      <FormDialog
        title={
          <>
            <Dot swatch={values.swatch} className="size-3.5" />
            {habit
              ? t('habits.editor.editTitle', { habit: habit.name })
              : t('habits.editor.createTitle')}
          </>
        }
        description={t('habits.editor.description')}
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
          {save.error ? (
            <Alert variant="destructive">
              <AlertDescription>{errorMessage(save.error)}</AlertDescription>
            </Alert>
          ) : null}
          <form.Field name="name">
            {(field) => (
              <TextField
                label={t('habits.editor.name')}
                placeholder={t('habits.editor.namePlaceholder')}
                autoComplete="off"
                maxLength={40}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
                error={fieldError(field)}
              />
            )}
          </form.Field>
          <form.Field name="swatch">
            {(field) => (
              <div className="flex flex-col gap-2">
                {/* Visible caption only: the picker's radiogroup carries the same name. */}
                <p aria-hidden="true" className="text-sm font-medium">
                  {t('habits.editor.swatch')}
                </p>
                <SwatchPicker
                  label={t('habits.editor.swatch')}
                  value={field.state.value}
                  onChange={field.handleChange}
                />
              </div>
            )}
          </form.Field>
          <form.Field name="block">
            {(field) => (
              <div className="flex flex-col gap-2">
                <Label htmlFor={blockId}>{t('habits.editor.block')}</Label>
                <Select
                  value={field.state.value}
                  onValueChange={(next) =>
                    field.handleChange(next as HabitFormValues['block'])
                  }
                >
                  <SelectTrigger
                    id={blockId}
                    className="w-full data-[size=default]:h-11"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {blocks.map((b) => {
                      const name = t(`blocks.${b.name}`)
                      return (
                        <SelectItem key={b.name} value={b.name}>
                          {b.start === null || b.end === null
                            ? t('habits.editor.absent', { block: name })
                            : t('habits.editor.blockOption', {
                                block: name,
                                range: hmRange(b.start, b.end),
                              })}
                        </SelectItem>
                      )
                    })}
                  </SelectContent>
                </Select>
              </div>
            )}
          </form.Field>
          <form.Field name="minutes">
            {(field) => (
              <div className="flex flex-col gap-2">
                <p aria-hidden="true" className="text-sm font-medium">
                  {t('habits.editor.length')}
                </p>
                <Segmented
                  label={t('habits.editor.length')}
                  value={String(field.state.value)}
                  onValueChange={(next) =>
                    field.handleChange(Number(next) as HabitMinutes)
                  }
                  options={HABIT_MINUTES.map((m) => ({
                    value: String(m),
                    label: t(`habits.editor.lengths.${m}`),
                  }))}
                />
              </div>
            )}
          </form.Field>
          <div className="flex flex-col gap-1">
            {preview ? (
              <p className="text-sm font-medium">
                {t('habits.editor.preview', {
                  range: hmRange(preview.start, preview.end),
                })}
              </p>
            ) : null}
            <p className="text-xs text-muted-foreground">
              {t('habits.editor.previewNote')}
            </p>
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {habit ? (
              <DeleteHabitButton habit={habit} onDeleted={onClose} />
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
                    : habit
                      ? t('habits.editor.save')
                      : t('habits.editor.create')}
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
