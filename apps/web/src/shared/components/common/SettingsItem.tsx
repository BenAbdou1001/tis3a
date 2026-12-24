import type { ReactNode } from 'react'
import { Label } from '@/shared/components/ui/label'
import { cn } from '@/shared/lib/utils'

interface SettingsItemProps {
  label: ReactNode
  /** The control's id: the label becomes its `<label>`. Without it the control names itself (Segmented, Stepper). */
  htmlFor?: string
  description?: ReactNode
  /** The control goes under the label at full width (seven days, a search), not beside it. */
  stacked?: boolean
  /** The control stays beside the label on small screens too (a switch). */
  inline?: boolean
  children?: ReactNode
  className?: string
}

/** One row of a settings card: the label and its note on the start side, the control on the end side. */
export function SettingsItem({
  label,
  htmlFor,
  description,
  stacked,
  inline,
  children,
  className,
}: SettingsItemProps) {
  return (
    <div
      className={cn(
        'flex min-h-19.25 flex-col justify-center gap-3 px-5 py-4 sm:px-8',
        !stacked && 'sm:flex-row sm:items-center sm:justify-between sm:gap-6',
        inline && 'flex-row items-center justify-between gap-6',
        className,
      )}
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        {htmlFor ? (
          <Label htmlFor={htmlFor}>{label}</Label>
        ) : (
          // The control carries the same name for screen readers.
          <p aria-hidden="true" className="text-sm font-medium">
            {label}
          </p>
        )}
        {description ? (
          <div className="text-sm text-muted-foreground">{description}</div>
        ) : null}
      </div>
      {children !== undefined ? (
        <div
          className={cn(
            'min-w-0',
            !stacked && 'sm:shrink-0',
            inline && 'flex shrink-0',
          )}
        >
          {children}
        </div>
      ) : null}
    </div>
  )
}
