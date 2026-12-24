import { t } from '@/shared/i18n/t'
import { MARK_SEGMENTS } from './BrandMark'

interface NineRingProps {
  /** Filled segments, 0 to 9: one per focus point. */
  value: number
  className?: string
  /** Accessible name; defaults to "N من 9". */
  label?: string
}

// The nine-segment ring of the mark (guides/frontend/ui-brand.md §5). Filled segments use the text colour,
// the rest the same colour at 25 %; the ring never flips in RTL.
export function NineRing({ value, className, label }: NineRingProps) {
  const filled = Math.min(9, Math.max(0, Math.round(value)))
  return (
    <svg
      viewBox="13 7 62 62"
      className={className}
      role="img"
      aria-label={label ?? t('common.ringLabel', { filled })}
    >
      {MARK_SEGMENTS.map((d, index) => (
        <path
          key={d}
          d={d}
          fill="none"
          stroke="currentColor"
          strokeWidth={11}
          opacity={index < filled ? 1 : 0.25}
          className="transition-opacity"
        />
      ))}
    </svg>
  )
}
