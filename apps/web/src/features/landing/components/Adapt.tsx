import { useRef, useState } from 'react'
import { Zap } from 'lucide-react'
import { t } from '@/shared/i18n/t'
import { duration, weekdayName } from '@/shared/lib/date'
import {
  ScrollTrigger,
  gsap,
  prefersReducedMotion,
  useGSAP,
} from '@/shared/lib/motion'
import { cn } from '@/shared/lib/utils'
import {
  AREAS,
  DONE_DAYS,
  POINTS_AFTER,
  POINTS_BEFORE,
  TODAY_INDEX,
  WEEK_DAYS,
  weeklyMinutes,
} from '../lib/story'
import type { StoryArea } from '../lib/story'
import { Container } from './Container'

const BG: Record<StoryArea, string> = {
  work: 'bg-swatch-violet',
  study: 'bg-swatch-teal',
  sport: 'bg-swatch-ochre',
}

/** The two lines between the three areas, as the count of points before each: [work, work + study]. */
const toCuts = (points: readonly number[]) => [
  points[0] ?? 0,
  (points[0] ?? 0) + (points[1] ?? 0),
]
const toPoints = ([first, second]: readonly number[]) => [
  first ?? 0,
  (second ?? 0) - (first ?? 0),
  9 - (second ?? 0),
]

/**
 * Adaptability, by hand: an urgent project lands and the remaining points move (4/3/2 to 6/2/1); then the visitor can
 * drag the lines between areas themselves. The days ahead redraw at once; the days already lived stay as they were.
 */
export function Adapt() {
  const scope = useRef<HTMLElement>(null)
  const [cuts, setCuts] = useState(() => toCuts(POINTS_BEFORE))
  const points = toPoints(cuts)

  // A line moves in whole points and never crosses its neighbour; each area keeps at least zero.
  const moveCut = (which: number, to: number) =>
    setCuts((current) => {
      const low = which === 0 ? 0 : (current[0] ?? 0)
      const high = which === 0 ? (current[1] ?? 9) : 9
      const next = [...current]
      next[which] = Math.min(high, Math.max(low, Math.round(to)))
      return next
    })

  useGSAP(
    () => {
      const root = scope.current
      if (!root) {
        return
      }
      const land = () => {
        if (!prefersReducedMotion()) {
          gsap
            .timeline()
            .fromTo(
              '[data-interruption]',
              { y: -40, opacity: 0, rotate: -8 },
              {
                y: 0,
                opacity: 1,
                rotate: 0,
                duration: 0.5,
                ease: 'back.out(2)',
              },
            )
            .to('[data-days]', { x: 8, duration: 0.05, yoyo: true, repeat: 5 })
        }
        // The interruption's rebalance, a beat later.
        gsap.delayedCall(prefersReducedMotion() ? 0 : 0.9, () =>
          setCuts(toCuts(POINTS_AFTER)),
        )
      }
      ScrollTrigger.create({
        trigger: root,
        start: 'top 45%',
        once: true,
        onEnter: land,
      })
    },
    { scope },
  )

  // The plan of a day ahead: the three areas in order, as shares of the focus time.
  const aheadBlocks = () => {
    let start = 6
    return AREAS.map((area, index) => {
      const width = ((points[index] ?? 0) / 9) * 84
      const block = { area, start, width }
      start += width + (width > 0 ? 1 : 0)
      return block
    })
  }

  return (
    <section
      ref={scope}
      aria-labelledby="adapt-title"
      className="border-t border-border"
    >
      <Container className="flex min-h-svh flex-col justify-center gap-12 py-24">
        <div className="flex flex-col gap-4">
          <h2
            id="adapt-title"
            className="text-[2.25rem] leading-[1.35] font-bold text-balance md:text-[4rem] md:leading-[1.3]"
          >
            {t('landing.story.adapt.title')}
          </h2>
          <p className="max-w-[40rem] text-lg leading-loose text-foreground/80 md:text-xl">
            {t('landing.story.adapt.body')}
          </p>
        </div>

        <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
          <div className="flex flex-col gap-6">
            <span
              data-interruption
              className="flex w-max items-center gap-2 rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background opacity-0"
            >
              <Zap aria-hidden="true" className="size-4" />
              {t('landing.story.interruption')}
            </span>
            {/* The nine points as one bar; the two lines between areas move. */}
            <div className="relative flex h-14 gap-0.5">
              {Array.from({ length: 9 }, (_, cell) => {
                const area =
                  cell < (cuts[0] ?? 0)
                    ? 'work'
                    : cell < (cuts[1] ?? 0)
                      ? 'study'
                      : 'sport'
                return (
                  <span
                    key={cell}
                    className={cn(
                      'flex-1 rounded-md transition-colors duration-200',
                      BG[area],
                    )}
                  />
                )
              })}
              {(['first', 'second'] as const).map((id, which) => (
                <input
                  key={id}
                  type="range"
                  min={0}
                  max={9}
                  step={1}
                  value={cuts[which] ?? 0}
                  onChange={(event) =>
                    moveCut(which, Number(event.target.value))
                  }
                  aria-label={t('landing.story.adapt.handle', {
                    first: t(`landing.story.areas.${AREAS[which] ?? 'work'}`),
                    second: t(
                      `landing.story.areas.${AREAS[which + 1] ?? 'sport'}`,
                    ),
                  })}
                  // Two sliders share the bar: only their thumbs take the pointer, so both stay reachable.
                  className="pointer-events-none absolute -inset-x-1.5 inset-y-0 z-10 h-full w-[calc(100%+0.75rem)] cursor-ew-resize appearance-none bg-transparent focus-visible:outline-none [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-[4.5rem] [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-foreground [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-[4.5rem] [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-foreground focus-visible:[&::-webkit-slider-thumb]:ring-[3px] focus-visible:[&::-webkit-slider-thumb]:ring-ring/50"
                />
              ))}
            </div>
            <ul className="flex flex-col gap-3">
              {AREAS.map((area, index) => (
                <li key={area} className="flex items-center gap-3 text-base">
                  <span className={cn('size-3 rounded-full', BG[area])} />
                  <span className="flex-1 font-medium">
                    {t(`landing.story.areas.${area}`)}
                  </span>
                  <span className="font-num text-muted-foreground">
                    {points[index]}
                  </span>
                  <span className="w-28 shrink-0 text-end whitespace-nowrap tabular-nums">
                    {duration(weeklyMinutes(points[index] ?? 0))}
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-sm text-muted-foreground">
              {t('landing.story.adapt.hint')}
            </p>
          </div>

          <ul data-days aria-hidden="true" className="flex flex-col gap-2">
            {WEEK_DAYS.map((day, index) => {
              const past = index < TODAY_INDEX
              return (
                <li key={day} className="flex items-center gap-3 text-sm">
                  <span
                    className={cn(
                      'w-20 shrink-0',
                      index === TODAY_INDEX
                        ? 'font-semibold'
                        : 'text-muted-foreground',
                    )}
                  >
                    {weekdayName(day)}
                  </span>
                  <span
                    className={cn(
                      'relative h-9 flex-1 rounded-lg',
                      past ? 'bg-muted/40' : 'bg-muted/70',
                    )}
                  >
                    {past
                      ? (DONE_DAYS[index] ?? []).map(([start, width, area]) => (
                          <span
                            key={start}
                            style={{
                              insetInlineStart: `${start}%`,
                              width: `${width}%`,
                            }}
                            className={cn(
                              'absolute inset-y-1.5 rounded-md opacity-60',
                              BG[area],
                            )}
                          />
                        ))
                      : aheadBlocks().map((block) => (
                          <span
                            key={block.area}
                            style={{
                              insetInlineStart: `${block.start}%`,
                              width: `${block.width}%`,
                            }}
                            className={cn(
                              'absolute inset-y-1.5 rounded-md transition-[inset-inline-start,width] duration-500 ease-out',
                              BG[block.area],
                            )}
                          />
                        ))}
                  </span>
                  <span className="w-10 shrink-0 text-xs text-muted-foreground">
                    {past ? t('landing.story.adapt.past') : null}
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      </Container>
    </section>
  )
}
