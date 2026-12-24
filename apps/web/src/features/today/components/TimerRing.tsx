import type { ReactNode } from 'react'
import { MARK_SEGMENTS } from '@/shared/components/common/BrandMark'
import { cn } from '@/shared/lib/utils'

/** The nine-segment ring as the timer's track, filled from the top by `progress` (0–1), with the readout inside. On a wide card it takes the height of its panel (`cqh`). */
export function TimerRing({
  progress,
  isStarted = false,
  className,
  children,
}: {
  progress: number
  /** A session runs: the segments light up in turn when it appears. */
  isStarted?: boolean
  /** Its text colour is the ring's. */
  className?: string
  children: ReactNode
}) {
  return (
    <div className="relative size-36 shrink-0 @2xl:size-[clamp(13rem,min(100cqh,50cqw),24rem)]">
      <svg
        viewBox="17 11 54 54"
        aria-hidden="true"
        className={cn('size-full transition-opacity', className)}
      >
        {MARK_SEGMENTS.map((d, index) => {
          const filled = Math.min(1, Math.max(0, progress * 9 - index))
          return (
            <g key={d} fill="none" stroke="currentColor" strokeWidth={5.5}>
              <path
                d={d}
                opacity={0.2}
                className={isStarted ? 'light-up' : undefined}
                style={{ animationDelay: `${index * 45}ms` }}
              />
              {filled > 0 ? (
                <path d={d} pathLength={1} strokeDasharray={`${filled} 1`} />
              ) : null}
            </g>
          )
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
        {children}
      </div>
    </div>
  )
}
