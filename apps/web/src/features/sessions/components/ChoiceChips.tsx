import type { ReactNode } from 'react'
import {
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/components/ui/toggle-group'
import { cn } from '@/shared/lib/utils'

interface ChoiceChipsProps {
  /** Accessible name of the group. */
  label: string
  /** Empty when nothing is picked (custom times). */
  value: string
  onValueChange: (value: string) => void
  options: readonly {
    value: string
    label: ReactNode
    ariaLabel?: string
    disabled?: boolean
    className?: string
  }[]
  className?: string
  itemClassName?: string
}

// One pick out of a few, as pill chips; the picked one in the accent. Pressing it again keeps it.
export function ChoiceChips({
  label,
  value,
  onValueChange,
  options,
  className,
  itemClassName,
}: ChoiceChipsProps) {
  return (
    <ToggleGroup
      type="single"
      dir="rtl"
      variant="outline"
      spacing={2}
      value={value}
      aria-label={label}
      onValueChange={(next) => (next ? onValueChange(next) : undefined)}
      className={cn('flex-wrap justify-start', className)}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          aria-label={option.ariaLabel}
          disabled={option.disabled}
          className={cn(
            'min-h-11 gap-2 rounded-full px-4 data-[state=on]:border-primary data-[state=on]:bg-accent data-[state=on]:text-accent-foreground',
            itemClassName,
            option.className,
          )}
        >
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
