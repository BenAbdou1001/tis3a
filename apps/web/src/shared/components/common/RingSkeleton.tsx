import { cn } from '@/shared/lib/utils'
import { MARK_SEGMENTS } from './BrandMark'

/** The nine-segment ring while its figures load: a light goes round it. */
export function RingSkeleton({ className }: { className?: string }) {
  return (
    <svg
      viewBox="17 11 54 54"
      aria-hidden="true"
      className={cn('text-muted-foreground', className)}
    >
      {MARK_SEGMENTS.map((d, index) => (
        <path
          key={d}
          d={d}
          fill="none"
          stroke="currentColor"
          strokeWidth={5.5}
          className="ring-wait"
          style={{ animationDelay: `${index * 160}ms` }}
        />
      ))}
    </svg>
  )
}
