import { useRef } from 'react'
import { MARK_SEGMENTS } from '@/shared/components/common/BrandMark'
import { t } from '@/shared/i18n/t'
import { duration } from '@/shared/lib/date'
import {
  gsap,
  inlineStartOrigin,
  prefersReducedMotion,
  useGSAP,
} from '@/shared/lib/motion'
import { cn } from '@/shared/lib/utils'
import {
  AREAS,
  POINTS_BEFORE,
  SCATTER,
  ringOwners,
  weeklyMinutes,
} from '../lib/story'
import type { StoryArea } from '../lib/story'
import { Container } from './Container'

const BG: Record<StoryArea, string> = {
  work: 'bg-swatch-violet',
  study: 'bg-swatch-teal',
  sport: 'bg-swatch-ochre',
}
const STROKE: Record<StoryArea, string> = {
  work: 'stroke-swatch-violet',
  study: 'stroke-swatch-teal',
  sport: 'stroke-swatch-ochre',
}
const owners = ringOwners(POINTS_BEFORE)
const TARGET = 19 * 60

/**
 * Direction: held in place while it plays. Nine pieces fly in from everywhere and lock into the ring one by one
 * (the count climbs to 9), take their areas' colours, and pour out as weekly hours.
 */
export function NinePoints() {
  const scope = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      if (!root || prefersReducedMotion()) {
        return
      }
      const count = root.querySelector('[data-count]')
      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        scrollTrigger: {
          trigger: root,
          // The first pieces are already flying in while the section arrives, so it never arrives blank.
          start: 'top 60%',
          end: 'bottom bottom',
          scrub: 0.6,
        },
      })
      const counter = { value: 0 }
      tl.from('[data-piece]', {
        x: (index: number) => (SCATTER[index]?.x ?? 0) * 0.9,
        y: (index: number) => (SCATTER[index]?.y ?? 0) * 0.9,
        rotation: (index: number) => (SCATTER[index]?.r ?? 0) * 2,
        opacity: 0,
        transformOrigin: '50% 50%',
        duration: 1,
        stagger: 0.12,
      })
        .to(
          counter,
          {
            value: 9,
            duration: 1.96,
            ease: 'none',
            onUpdate: () => {
              if (count) {
                count.textContent = String(Math.round(counter.value))
              }
            },
          },
          0,
        )
        .from('[data-piece-area]', {
          opacity: 0,
          duration: 0.4,
          stagger: 0.06,
        })
        .addLabel('hours', '-=0.2')
        .from(
          '[data-area-row]',
          { opacity: 0, y: 16, duration: 0.5, stagger: 0.15 },
          'hours',
        )
        .from(
          '[data-area-bar]',
          {
            scaleX: 0,
            transformOrigin: inlineStartOrigin(),
            duration: 0.8,
            stagger: 0.15,
          },
          'hours',
        )
      root.querySelectorAll('[data-area-hours]').forEach((node, index) => {
        const minutes = weeklyMinutes(POINTS_BEFORE[index] ?? 0)
        const proxy = { value: 0 }
        tl.to(
          proxy,
          {
            value: minutes,
            duration: 0.8,
            ease: 'none',
            onUpdate: () => {
              node.textContent = duration(Math.round(proxy.value / 30) * 30)
            },
          },
          `hours+=${index * 0.15}`,
        )
      })
      tl.to({}, { duration: 0.6 })
    },
    { scope },
  )

  return (
    <section
      ref={scope}
      aria-labelledby="points-title"
      className="relative h-[260svh]"
    >
      <div className="sticky top-0 flex h-svh items-center overflow-clip">
        <Container className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20">
          <div className="flex flex-col gap-5">
            <h2
              id="points-title"
              className="text-[2.25rem] leading-[1.35] font-bold text-balance md:text-[4rem] md:leading-[1.3]"
            >
              {t('landing.story.points.title')}
            </h2>
            <p className="max-w-[32rem] text-lg leading-loose text-foreground/80 md:text-xl">
              {t('landing.story.points.body')}
            </p>
            <ul aria-hidden="true" className="mt-4 flex flex-col gap-4">
              {AREAS.map((area, index) => (
                <li
                  key={area}
                  data-area-row
                  className="flex items-center gap-4 text-base md:text-lg"
                >
                  <span className="w-20 shrink-0 font-medium">
                    {t(`landing.story.areas.${area}`)}
                  </span>
                  <span className="relative h-3 flex-1 rounded-full bg-muted">
                    <span
                      data-area-bar
                      style={{
                        width: `${(weeklyMinutes(POINTS_BEFORE[index] ?? 0) / TARGET) * 100}%`,
                      }}
                      className={cn(
                        'absolute inset-y-0 start-0 rounded-full',
                        BG[area],
                      )}
                    />
                  </span>
                  <span
                    data-area-hours
                    className="w-28 shrink-0 text-end whitespace-nowrap tabular-nums"
                  >
                    {duration(weeklyMinutes(POINTS_BEFORE[index] ?? 0))}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div
            aria-hidden="true"
            className="relative mx-auto aspect-square w-[min(72vw,26rem)] lg:order-first lg:w-[min(36vw,32rem)]"
          >
            <svg viewBox="13 7 62 62" className="size-full overflow-visible">
              {MARK_SEGMENTS.map((d, index) => (
                <g key={d} data-piece>
                  <path
                    d={d}
                    fill="none"
                    strokeWidth={11}
                    className="stroke-foreground"
                  />
                  <path
                    data-piece-area
                    d={d}
                    fill="none"
                    strokeWidth={11}
                    className={STROKE[owners[index] ?? 'work']}
                  />
                </g>
              ))}
            </svg>
            <span
              data-count
              className="font-num absolute inset-0 flex items-center justify-center text-7xl font-medium md:text-8xl"
            >
              9
            </span>
          </div>
        </Container>
      </div>
    </section>
  )
}
