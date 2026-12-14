import { useState } from 'react'
import type { ComponentProps } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { TextField } from '@/shared/components/common/TextField'
import { t } from '@/shared/i18n/t'

type PasswordFieldProps = Omit<
  ComponentProps<typeof TextField>,
  'type' | 'endAdornment' | 'label'
> & { label?: string }

/** A password input with a show/hide button. */
export function PasswordField({ label, ...props }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye
  return (
    <TextField
      {...props}
      label={label ?? t('auth.fields.password')}
      type={visible ? 'text' : 'password'}
      dir="ltr"
      endAdornment={
        <button
          type="button"
          aria-label={t(
            visible ? 'auth.fields.hidePassword' : 'auth.fields.showPassword',
          )}
          aria-pressed={visible}
          onClick={() => setVisible((shown) => !shown)}
          className="flex size-11 items-center justify-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <Icon aria-hidden className="size-5" />
        </button>
      }
    />
  )
}
