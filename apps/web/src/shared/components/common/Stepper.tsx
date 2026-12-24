import { Minus, Plus } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { cn } from '@/shared/lib/utils'

interface StepperProps {
  value: number
  onChange: (value: number) => void
  /** Accessible name of the whole control, e.g. the area the points belong to. */
  label: string
  min?: number
  max?: number
  step?: number
  className?: string
}

// "− value +" with 44 px targets. At a limit the button stays focusable (aria-disabled), so keyboard focus is not lost. Fixed left-to-right like the digits it edits: minus on the left, plus on the right.
export function Stepper({
  value,
  onChange,
  label,
  min = 0,
  max = Number.POSITIVE_INFINITY,
  step = 1,
  className,
}: StepperProps) {
  return (
    <fieldset
      aria-label={label}
      dir="ltr"
      className={cn(
        'm-0 inline-flex min-w-0 items-center gap-2 border-0 p-0',
        className,
      )}
    >
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-11 aria-disabled:opacity-50"
        aria-label={t('common.stepper.decrease')}
        aria-disabled={value <= min}
        onClick={() => value > min && onChange(Math.max(min, value - step))}
      >
        <Minus aria-hidden="true" />
      </Button>
      <output className="min-w-10 text-center text-base font-medium tabular-nums">
        <span
          key={value}
          className="inline-block animate-in fade-in-0 zoom-in-75"
        >
          {value}
        </span>
      </output>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-11 aria-disabled:opacity-50"
        aria-label={t('common.stepper.increase')}
        aria-disabled={value >= max}
        onClick={() => value < max && onChange(Math.min(max, value + step))}
      >
        <Plus aria-hidden="true" />
      </Button>
    </fieldset>
  )
}
