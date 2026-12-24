import type { Swatch } from '@tis3a/contracts'
import { Dot } from '@/shared/components/common/Dot'

interface AreaNameProps {
  name: string
  swatch: Swatch
}

/** An area's dot and name, cut to one line. */
export function AreaName({ name, swatch }: AreaNameProps) {
  return (
    <span className="flex min-w-0 items-center gap-2.5 font-medium">
      <Dot swatch={swatch} />
      <span className="truncate">{name}</span>
    </span>
  )
}
