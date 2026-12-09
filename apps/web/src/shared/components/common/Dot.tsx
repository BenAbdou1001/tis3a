import type { Swatch } from '@tis3a/contracts'
import { SWATCH_BG } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'

interface DotProps {
  swatch: Swatch
  className?: string
}

// The colour of an area or a habit. Decoration only: the name always sits next to it.
export function Dot({ swatch, className }: DotProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-block size-2.5 shrink-0 rounded-full',
        SWATCH_BG[swatch],
        className,
      )}
    />
  )
}
