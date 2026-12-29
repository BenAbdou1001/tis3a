import { useId, useState } from 'react'
import { useForm, useStore } from '@tanstack/react-form'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { Dot } from '@/shared/components/common/Dot'
import { SwatchPicker } from '@/shared/components/common/SwatchPicker'
import { TextField } from '@/shared/components/common/TextField'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { FormDialog } from '@/shared/components/common/FormDialog'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { useDirtyGuard } from '@/shared/hooks/use-dirty-guard'
import { errorMessage, t } from '@/shared/i18n/t'
import { fieldError } from '@/shared/lib/field-error'
import { toast } from '@/shared/stores/toast-store'
import { ApiError } from '@/shared/types'
import { toFormValues } from '../api/mappers'
import { useSaveArea } from '../api/mutations'
import { areaFormSchema } from '../lib/schema'
import type { Area } from '../types'
import { ArchiveAreaButton } from './ArchiveAreaButton'
import { SubCategoryList } from './SubCategoryList'
import { SubCategoryRow } from './SubCategoryRow'

interface AreaFormProps {
  /** Absent when creating. */
  area?: Area
  /** Every active area, for the first unused swatch. */
  areas: readonly Area[]
  onSaved?: () => void
  onClose: () => void
}

const isNameTaken = (error: unknown) =>
  error instanceof ApiError && error.statusCodeKey === 'nameTaken'

export function AreaForm({ area, areas, onSaved, onClose }: AreaFormProps) {
  const save = useSaveArea(area?.id)
  const newSubId = useId()
  const [newSub, setNewSub] = useState('')
  const form = useForm({
    defaultValues: toFormValues(area, areas),
    validators: { onChange: areaFormSchema },
    onSubmit: async ({ value }) => {
      let saved
      try {
        saved = await save.mutateAsync(value)
      } catch {
        // Shown from `save.error`: on the name field or above the form.
        return
      }
      toast(t('areas.editor.saved', { area: saved.name }))
      onSaved?.()
      onClose()
    },
  })
  const dirty = useStore(form.store, (state) => state.isDirty)
  const swatch = useStore(form.store, (state) => state.values.swatch)
  const guard = useDirtyGuard(dirty || newSub.trim() !== '', onClose)
  // `areas.nameTaken` belongs to the name field; anything else is a form-level message.
  const failure = save.error && !isNameTaken(save.error) ? save.error : null

  return (
    <>
      <FormDialog
        description={t('areas.editor.description')}
        title={
          <>
            <Dot swatch={swatch} className="size-3.5" />
            {area ? t('areas.editor.editTitle') : t('areas.editor.createTitle')}
          </>
        }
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
          <form.Field name="name">
            {(field) => (
              <TextField
                label={t('areas.editor.name')}
                placeholder={t('areas.editor.namePlaceholder')}
                autoComplete="off"
                maxLength={40}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => {
                  save.reset()
                  field.handleChange(event.target.value)
                }}
                error={
                  fieldError(field) ??
                  (isNameTaken(save.error)
                    ? t('errors.areas.nameTaken')
                    : undefined)
                }
              />
            )}
          </form.Field>
          <form.Field name="swatch">
            {(field) => (
              <div className="flex flex-col gap-2">
                {/* Visible caption only: the picker's radiogroup carries the same name. */}
                <p aria-hidden="true" className="text-sm font-medium">
                  {t('areas.editor.swatch')}
                </p>
                <SwatchPicker
                  label={t('areas.editor.swatch')}
                  value={field.state.value}
                  onChange={field.handleChange}
                />
              </div>
            )}
          </form.Field>
          <form.Field name="subCategories" mode="array">
            {(list) => (
              <SubCategoryList
                count={list.state.value.length}
                inputId={newSubId}
                newName={newSub}
                onNewNameChange={setNewSub}
                onAdd={(name) =>
                  list.pushValue({ key: crypto.randomUUID(), name })
                }
              >
                {list.state.value.map((item, index) => (
                  <form.Field
                    key={item.key}
                    name={`subCategories[${index}].name`}
                  >
                    {(field) => (
                      <SubCategoryRow
                        swatch={swatch}
                        name={item.name}
                        isFirst={index === 0}
                        isLast={index === list.state.value.length - 1}
                        onMove={(step) => list.moveValue(index, index + step)}
                        onDrag={list.moveValue}
                        onRemove={() => {
                          list.removeValue(index)
                          // The focused X is gone with its row; keep focus in the list.
                          document.getElementById(newSubId)?.focus()
                        }}
                        error={fieldError(field)}
                        errorId={`${newSubId}-${item.key}-error`}
                      >
                        <Input
                          aria-label={t('areas.subs.itemName', {
                            index: index + 1,
                          })}
                          aria-invalid={fieldError(field) ? true : undefined}
                          aria-describedby={
                            fieldError(field)
                              ? `${newSubId}-${item.key}-error`
                              : undefined
                          }
                          maxLength={40}
                          className="h-11 border-0 bg-transparent px-1 shadow-none"
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) =>
                            field.handleChange(event.target.value)
                          }
                        />
                      </SubCategoryRow>
                    )}
                  </form.Field>
                ))}
              </SubCategoryList>
            )}
          </form.Field>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {area ? (
              <ArchiveAreaButton area={area} onArchived={onClose} />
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
                    : area
                      ? t('areas.editor.save')
                      : t('areas.editor.create')}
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
