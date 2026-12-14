import { useId } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { cn } from '@/shared/lib/utils'

interface TextFieldProps extends Omit<
  ComponentProps<'input'>,
  'id' | 'aria-invalid' | 'aria-describedby'
> {
  label: string
  /** Shown instead of the hint, in the error colour; marks the input invalid. */
  error?: ReactNode
  hint?: ReactNode
  /** Sits inside the input at its end (a show/hide button). */
  endAdornment?: ReactNode
}

/** A labelled input with its hint or error wired for screen readers; 44 px tall. */
export function TextField({
  label,
  error,
  hint,
  endAdornment,
  className,
  dir,
  ...props
}: TextFieldProps) {
  const id = useId()
  const noteId = `${id}-note`
  const note = error ?? hint
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {/* The wrapper shares the input's direction, so `end` and `pe` point to the same side. */}
      <div className="relative" dir={dir}>
        <Input
          {...props}
          dir={dir}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? noteId : undefined}
          className={cn('h-11', endAdornment ? 'pe-11' : '', className)}
        />
        {endAdornment ? (
          <div className="absolute inset-y-0 end-0 flex">{endAdornment}</div>
        ) : null}
      </div>
      {note ? (
        <p
          id={noteId}
          className={cn(
            'text-sm',
            error ? 'text-destructive' : 'text-muted-foreground',
          )}
        >
          {note}
        </p>
      ) : null}
    </div>
  )
}
