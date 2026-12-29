import { useState } from 'react'
import type { ComponentProps } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { TextField } from '@/shared/components/common/TextField'
import { t } from '@/shared/i18n/t'
import { PASSWORD_MIN } from '../lib/schemas'

type PasswordFieldProps = Omit<
  ComponentProps<typeof TextField>,
  'type' | 'endAdornment' | 'label'
> & {
  label?: string
  /** For a new password: how far the typed one is from long enough, live. */
  meter?: boolean
}

// How many characters are still missing, then a quiet "fine".
function passwordHint(length: number): string {
  if (length === 0) {
    return t('auth.register.passwordHint')
  }
  return length >= PASSWORD_MIN
    ? t('auth.register.passwordOk')
    : t('auth.register.passwordRemaining', { count: PASSWORD_MIN - length })
}

// Length is the one rule of a password, so it is the one thing measured. Spans: it sits inside the hint's paragraph.
function PasswordMeter({ length }: { length: number }) {
  return (
    <span className="flex flex-col gap-1.5">
      <span
        aria-hidden="true"
        className="block h-1 overflow-hidden rounded-full bg-muted"
      >
        <span
          className="block h-full origin-left bg-primary transition-transform rtl:origin-right"
          style={{ transform: `scaleX(${Math.min(length / PASSWORD_MIN, 1)})` }}
        />
      </span>
      <span aria-live="polite">{passwordHint(length)}</span>
    </span>
  )
}

/** A password input with a show/hide button. */
export function PasswordField({
  label,
  meter = false,
  hint,
  ...props
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye
  return (
    <TextField
      {...props}
      hint={
        meter ? (
          <PasswordMeter length={String(props.value ?? '').length} />
        ) : (
          hint
        )
      }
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
          <Icon
            key={String(visible)}
            aria-hidden
            className="icon-swap size-5"
          />
        </button>
      }
    />
  )
}
