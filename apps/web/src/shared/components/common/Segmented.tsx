import {
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/components/ui/toggle-group'
import { cn } from '@/shared/lib/utils'

interface SegmentedOption<Value extends string> {
  value: Value
  label: string
}

interface SegmentedProps<Value extends string> {
  options: readonly SegmentedOption<Value>[]
  value: Value
  onValueChange: (value: Value) => void
  /** Accessible name of the group. */
  label: string
  className?: string
}

// One choice out of a few, as the brand pill: a muted track, the selected option lifted. Never empty: pressing the
// selected option again keeps it.
export function Segmented<Value extends string>({
  options,
  value,
  onValueChange,
  label,
  className,
}: SegmentedProps<Value>) {
  return (
    <ToggleGroup
      type="single"
      // Radix defaults to ltr without a provider: arrow keys must follow the Arabic reading order.
      dir="rtl"
      spacing={1}
      value={value}
      aria-label={label}
      onValueChange={(next) => {
        const chosen = options.find((option) => option.value === next)
        if (chosen) {
          onValueChange(chosen.value)
        }
      }}
      className={cn('w-full rounded-full bg-muted p-1', className)}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          className="min-h-11 shrink basis-0 flex-1 rounded-full px-2 hover:bg-background/60 focus-visible:ring-ring sm:px-4"
        >
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
