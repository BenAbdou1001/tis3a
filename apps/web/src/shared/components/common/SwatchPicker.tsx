import { SWATCHES } from '@tis3a/contracts'
import type { Swatch } from '@tis3a/contracts'
import { Check } from 'lucide-react'
import { useId } from 'react'
import { t } from '@/shared/i18n/t'
import { SWATCH_BG } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'

interface SwatchPickerProps {
  value: Swatch
  onChange: (value: Swatch) => void
  /** Accessible name of the group, e.g. "لون المجال". */
  label: string
  className?: string
}

// The eight area colours. Native radios: one tab stop, arrow keys move and select, the browser handles RTL.
export function SwatchPicker({
  value,
  onChange,
  label,
  className,
}: SwatchPickerProps) {
  const name = useId()
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('flex flex-wrap gap-1', className)}
    >
      {SWATCHES.map((swatch) => (
        <label
          key={swatch}
          className="relative flex size-11 cursor-pointer items-center justify-center rounded-full has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
        >
          <input
            type="radio"
            name={name}
            value={swatch}
            checked={value === swatch}
            onChange={() => onChange(swatch)}
            aria-label={t(`common.swatches.${swatch}`)}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className={cn(
              'size-8 rounded-full ring-offset-2 ring-offset-card peer-checked:ring-2 peer-checked:ring-foreground',
              SWATCH_BG[swatch],
            )}
          />
          <Check
            aria-hidden="true"
            className="absolute hidden size-4 text-card peer-checked:block"
          />
        </label>
      ))}
    </div>
  )
}
