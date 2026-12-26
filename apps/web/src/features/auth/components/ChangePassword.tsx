import { useState } from 'react'
import { useForm, useStore } from '@tanstack/react-form'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { FormDialog } from '@/shared/components/common/FormDialog'
import { SettingsItem } from '@/shared/components/common/SettingsItem'
import { Button } from '@/shared/components/ui/button'
import { useDirtyGuard } from '@/shared/hooks/use-dirty-guard'
import { t } from '@/shared/i18n/t'
import { fieldError } from '@/shared/lib/field-error'
import { toast } from '@/shared/stores/toast-store'
import { toFormFailure } from '../api/mappers'
import { useChangePassword } from '../api/mutations'
import { changeSchema } from '../lib/schemas'
import type { FormFailure } from '../types'
import { FormAlert } from './FormAlert'
import { PasswordField } from './PasswordField'

/** The password row of Settings, for an account that has one. */
export function ChangePassword() {
  const [open, setOpen] = useState(false)
  return (
    <SettingsItem label={t('auth.fields.password')}>
      <Button
        type="button"
        variant="outline"
        className="h-11"
        onClick={() => setOpen(true)}
      >
        {t('auth.change.open')}
      </Button>
      {open ? <ChangePasswordDialog onClose={() => setOpen(false)} /> : null}
    </SettingsItem>
  )
}

function ChangePasswordDialog({ onClose }: { onClose: () => void }) {
  const change = useChangePassword()
  const [failure, setFailure] = useState<FormFailure | null>(null)
  const form = useForm({
    defaultValues: { current: '', password: '', confirm: '' },
    validators: { onChange: changeSchema },
    onSubmit: async ({ value }) => {
      setFailure(null)
      try {
        await change.mutateAsync({
          currentPassword: value.current,
          newPassword: value.password,
        })
      } catch (error) {
        setFailure(toFormFailure(error))
        return
      }
      toast(t('auth.change.done'))
      onClose()
    },
  })
  const guard = useDirtyGuard(
    useStore(form.store, (state) => state.isDirty),
    onClose,
  )

  return (
    <>
      <FormDialog
        title={t('auth.change.open')}
        description={t('auth.change.note')}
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
          {failure?.field === null ? (
            <FormAlert message={failure.message} />
          ) : null}
          <form.Field name="current">
            {(field) => (
              <PasswordField
                label={t('auth.fields.currentPassword')}
                autoComplete="current-password"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => {
                  setFailure(null)
                  field.handleChange(event.target.value)
                }}
                error={
                  fieldError(field) ??
                  (failure?.field === 'current' ? failure.message : undefined)
                }
              />
            )}
          </form.Field>
          <form.Field name="password">
            {(field) => (
              <PasswordField
                label={t('auth.fields.newPassword')}
                autoComplete="new-password"
                hint={t('auth.register.passwordHint')}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
                error={fieldError(field)}
              />
            )}
          </form.Field>
          <form.Field name="confirm">
            {(field) => (
              <PasswordField
                label={t('auth.fields.confirmPassword')}
                autoComplete="new-password"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
                error={fieldError(field)}
              />
            )}
          </form.Field>
          {/* The dialog's description says it to a screen reader. */}
          <p aria-hidden="true" className="text-sm text-muted-foreground">
            {t('auth.change.note')}
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={guard.requestClose}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              className="min-h-11"
              disabled={change.isPending}
            >
              {change.isPending ? t('common.pending') : t('auth.reset.submit')}
            </Button>
          </div>
        </form>
      </FormDialog>
      <ConfirmDialog {...guard.confirmProps} />
    </>
  )
}
