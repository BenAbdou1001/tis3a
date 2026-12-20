import { useForm, useStore } from '@tanstack/react-form'
import { CLOSE_NOTE_MAX } from '@tis3a/contracts'
import type { CloseMode } from '@tis3a/contracts'
import { Moon, Share2 } from 'lucide-react'
import { useId } from 'react'
import type { ReactNode } from 'react'
import { z } from 'zod'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { FormDialog } from '@/shared/components/common/FormDialog'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'
import { useDirtyGuard } from '@/shared/hooks/use-dirty-guard'
import { errorMessage, t } from '@/shared/i18n/t'
import { fullDate } from '@/shared/lib/date'
import { fieldError } from '@/shared/lib/field-error'
import { useCloseDay } from '../api/mutations'
import type { CloseDay, CloseHabit, ClosePreview } from '../types'
import { CloseSummary } from './CloseSummary'

interface CloseDialogProps {
  day: CloseDay
  preview: ClosePreview
  habitCheck: (habit: CloseHabit) => ReactNode
  /** The day is closed: quietly, or on to the share dialog. */
  onClosed: (closeId: string, mode: CloseMode) => void
  onCancel: () => void
}

// Messages are catalogue keys (forms-and-tables §1).
const noteSchema = z.object({
  note: z.string().max(CLOSE_NOTE_MAX, 'close.dialog.noteTooLong'),
})

/** "ختام اليوم" (FR-02, FR-03): the day's summary, an optional note, then a quiet close or a close and share. */
export function CloseDialog({
  day,
  preview,
  habitCheck,
  onClosed,
  onCancel,
}: CloseDialogProps) {
  const create = useCloseDay(day.date)
  const noteId = useId()
  const form = useForm({
    defaultValues: { note: '' },
    validators: { onChange: noteSchema },
    onSubmitMeta: { mode: 'quiet' } as { mode: CloseMode },
    onSubmit: async ({ value, meta }) => {
      let close
      try {
        close = await create.mutateAsync({ note: value.note, mode: meta.mode })
      } catch {
        // Shown from `create.error` above the buttons.
        return
      }
      onClosed(close.id, meta.mode)
    },
  })
  const dirty = useStore(form.store, (state) => state.isDirty)
  const guard = useDirtyGuard(dirty, onCancel)

  return (
    <>
      <FormDialog
        title={
          <>
            <Moon aria-hidden="true" className="size-4 text-primary" />
            {t('close.dialog.title')}
            {/* Out of the dialog's name: it stays "ختام اليوم". */}
            <span
              aria-hidden="true"
              className="rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground"
            >
              {t('close.dialog.badge')}
            </span>
            <span
              aria-hidden="true"
              className="ms-auto text-xs font-normal text-muted-foreground"
            >
              {fullDate(day.date)}
            </span>
          </>
        }
        description={t('close.dialog.description')}
        onOpenChange={guard.onOpenChange}
        contentProps={guard.contentProps}
      >
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            void form.handleSubmit({ mode: 'share' })
          }}
        >
          <CloseSummary day={day} preview={preview} habitCheck={habitCheck} />
          <form.Field name="note">
            {(field) => {
              const error = fieldError(field)
              return (
                <div className="flex flex-col gap-2">
                  <Label htmlFor={noteId}>{t('close.dialog.note')}</Label>
                  <Textarea
                    id={noteId}
                    rows={2}
                    maxLength={CLOSE_NOTE_MAX}
                    placeholder={t('close.dialog.notePlaceholder')}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={`${noteId}-count`}
                    className="resize-none bg-background"
                  />
                  <p
                    id={`${noteId}-count`}
                    className={
                      error
                        ? 'text-xs text-destructive'
                        : 'text-end text-xs text-muted-foreground'
                    }
                  >
                    {error ?? (
                      // "0 / 280" reads left to right inside the Arabic line.
                      <span dir="ltr">
                        {t('close.dialog.noteCount', {
                          count: field.state.value.length,
                          max: CLOSE_NOTE_MAX,
                        })}
                      </span>
                    )}
                  </p>
                </div>
              )
            }}
          </form.Field>
          {create.error ? (
            <Alert variant="destructive">
              <AlertDescription>{errorMessage(create.error)}</AlertDescription>
            </Alert>
          ) : null}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
            <p className="text-xs text-muted-foreground sm:me-auto">
              {t('close.dialog.hint')}
            </p>
            <form.Subscribe selector={(state) => state.isSubmitting}>
              {(submitting) => (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    className="min-h-11"
                    onClick={guard.requestClose}
                  >
                    {t('common.cancel')}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11"
                    disabled={submitting}
                    onClick={() => void form.handleSubmit({ mode: 'quiet' })}
                  >
                    {t('close.dialog.quiet')}
                  </Button>
                  <Button
                    type="submit"
                    className="min-h-11"
                    disabled={submitting}
                  >
                    <Share2 aria-hidden="true" />
                    {t('close.dialog.share')}
                  </Button>
                </>
              )}
            </form.Subscribe>
          </div>
        </form>
      </FormDialog>
      <ConfirmDialog {...guard.confirmProps} />
    </>
  )
}
