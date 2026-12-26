import type { Swatch } from '@tis3a/contracts'
import type { ReactNode } from 'react'
import { arcPath } from '@/shared/lib/arc'
import { SWATCH_INK } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'

/** One of the nine focus points. */
export interface RingPoint {
  /** The area it went to; `null` while it went to none. */
  swatch: Swatch | null
  /** The part of it that is full, 0 to 1. */
  fill: number
  /** Drawn thicker: the points in view. */
  strong?: boolean
  /** Waiting to be given: a dashed place in the action colour. */
  open?: boolean
}

interface PointsRingProps {
  /** Nine, clockwise from the top. */
  points: readonly RingPoint[]
  /** Accessible name: what the ring says. */
  label: string
  /** In the middle. */
  children: ReactNode
  /** The points come in one after the other. */
  arrives?: boolean
  className?: string
}

const SIZE = 360
const RADIUS = 156
const SLICE = 40
const GAP = 6
const ARRIVE_STEP_MS = 95

/** The week's nine focus points as the segments of the mark, each in the colour of its area. Never flips in RTL. */
export function PointsRing({
  points,
  label,
  children,
  arrives = false,
  className,
}: PointsRingProps) {
  return (
    <div data-ring className={cn('relative aspect-square', className)}>
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label={label}
        className="size-full"
      >
        {points.map((point, index) => {
          const from = index * SLICE + GAP / 2
          const sweep = SLICE - GAP
          const width = point.strong ? 48 : 32
          return (
            <g
              key={from}
              fill="none"
              stroke="currentColor"
              strokeWidth={width}
              style={
                arrives
                  ? { animationDelay: `${index * ARRIVE_STEP_MS}ms` }
                  : undefined
              }
              className={cn(
                'transition-[stroke-width,color]',
                arrives &&
                  'animate-in fade-in-0 [animation-fill-mode:backwards]',
                point.open
                  ? 'text-primary'
                  : point.swatch
                    ? SWATCH_INK[point.swatch]
                    : 'text-muted-foreground',
              )}
            >
              <path
                d={arcPath(SIZE / 2, RADIUS, from, sweep)}
                className={point.open ? 'opacity-10' : 'opacity-[0.34]'}
              />
              {point.open ? (
                <>
                  <path
                    d={arcPath(SIZE / 2, RADIUS, from, sweep)}
                    strokeWidth={2.5}
                    strokeDasharray="7 7"
                  />
                  {/* Unseen: the size and place of the guide's dot when it is the point to give. */}
                  <circle
                    data-open-point
                    r={13}
                    cx={SIZE / 2}
                    cy={SIZE / 2 - RADIUS}
                    stroke="none"
                    transform={`rotate(${from + sweep / 2} ${SIZE / 2} ${SIZE / 2})`}
                  />
                </>
              ) : null}
              {point.fill > 0 ? (
                <path
                  d={arcPath(
                    SIZE / 2,
                    RADIUS,
                    from,
                    sweep * Math.min(1, point.fill),
                  )}
                />
              ) : null}
            </g>
          )
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  )
}
