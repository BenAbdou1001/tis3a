import { useRef } from 'react'
import { MARK_SEGMENTS } from '@/shared/components/common/BrandMark'
import { t } from '@/shared/i18n/t'
import { duration } from '@/shared/lib/date'
import {
  EASE_OUT,
  gsap,
  prefersReducedMotion,
  useGSAP,
} from '@/shared/lib/motion'
import { cn } from '@/shared/lib/utils'
import { DEMO_AREAS, plannedMinutes, segmentOwners } from '../lib/demo'
import { Briefcase, OpenBook, Shoe } from './IntroArt'

const ART = { work: Briefcase, study: OpenBook, sport: Shoe } as const

// Whole class names, so Tailwind sees them: the ring segments take their area's swatch.
const SEGMENT_STROKE = {
  violet: 'stroke-swatch-violet',
  teal: 'stroke-swatch-teal',
  ochre: 'stroke-swatch-ochre',
} as const

// Where each of the nine segments waits before it joins the ring: scattered attention, fixed so both renders agree.
const SCATTER = [
  { x: -34, y: -22, rotation: -40 },
  { x: 30, y: -30, rotation: 55 },
  { x: 38, y: 6, rotation: -25 },
  { x: 26, y: 34, rotation: 70 },
  { x: -6, y: 40, rotation: -60 },
  { x: -36, y: 26, rotation: 35 },
  { x: -42, y: -4, rotation: -80 },
  { x: -18, y: -38, rotation: 20 },
  { x: 8, y: -42, rotation: -15 },
]

/** Hours that count to their new value when a point moves: cause (the point) and effect (the hours) stay visible together. */
function Hours({ minutes }: { minutes: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const shown = useRef(0)
  useGSAP(
    () => {
      const node = ref.current
      if (!node) {
        return
      }
      const counter = { value: shown.current }
      gsap.to(counter, {
        value: minutes,
        duration: prefersReducedMotion() ? 0 : 0.6,
        ease: EASE_OUT,
        onUpdate: () => {
          shown.current = counter.value
          node.textContent = duration(Math.round(counter.value / 30) * 30)
        },
      })
    },
    { dependencies: [minutes] },
  )
  return (
    <span ref={ref} className="tabular-nums">
      {duration(minutes)}
    </span>
  )
}

/** Scene 1: the nine points gather into the ring, take their areas' colours and become weekly hours. */
export function IntroPoints({
  points,
  onGive,
}: {
  points: readonly number[]
  onGive: (area: number) => void
}) {
  const scope = useRef<HTMLDivElement>(null)
  const owners = segmentOwners(points)

  useGSAP(
    () => {
      if (prefersReducedMotion()) {
        return
      }
      const tl = gsap.timeline({ defaults: { ease: EASE_OUT } })
      tl.from('[data-segment]', {
        x: (index: number) => SCATTER[index]?.x ?? 0,
        y: (index: number) => SCATTER[index]?.y ?? 0,
        rotation: (index: number) => SCATTER[index]?.rotation ?? 0,
        opacity: 0,
        transformOrigin: '50% 50%',
        duration: 1.1,
        stagger: 0.06,
      })
        .from('[data-nine]', { scale: 0.6, opacity: 0, duration: 0.4 }, '-=0.3')
        .from(
          '[data-area]',
          { y: 12, opacity: 0, duration: 0.45, stagger: 0.1 },
          '-=0.2',
        )
        .from(
          '[data-area-art]',
          {
            scale: 0,
            rotation: -25,
            duration: 0.5,
            stagger: 0.1,
            ease: 'back.out(2.2)',
          },
          '<0.1',
        )
    },
    { scope },
  )

  return (
    <div
      ref={scope}
      className="flex flex-col items-center gap-6 sm:flex-row sm:gap-10"
    >
      <div aria-hidden="true" className="relative size-40 shrink-0 sm:size-48">
        <svg viewBox="13 7 62 62" className="size-full overflow-visible">
          {MARK_SEGMENTS.map((d, index) => {
            const area = DEMO_AREAS[owners[index] ?? 0]
            return (
              <path
                key={d}
                data-segment
                d={d}
                fill="none"
                strokeWidth={11}
                className={cn(
                  'transition-[stroke] duration-300',
                  area ? SEGMENT_STROKE[area.swatch] : '',
                )}
              />
            )
          })}
        </svg>
        <span
          data-nine
          className="font-num absolute inset-0 flex items-center justify-center text-4xl font-medium"
        >
          9
        </span>
      </div>
      <ul className="flex w-full flex-col gap-1">
        {DEMO_AREAS.map((area, index) => {
          const name = t(`onboarding.intro.points.areas.${area.id}`)
          const AreaArt = ART[area.id]
          return (
            <li key={area.id} data-area>
              <button
                type="button"
                onClick={() => onGive(index)}
                aria-label={t('onboarding.intro.points.give', { area: name })}
                className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-start transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none motion-safe:active:scale-[0.98]"
              >
                <span
                  data-area-art
                  aria-hidden="true"
                  className="size-9 shrink-0 text-foreground"
                >
                  <AreaArt />
                </span>
                <span className="flex-1 text-base font-medium">{name}</span>
                <span className="text-sm text-muted-foreground">
                  {t('onboarding.intro.points.points', {
                    count: points[index] ?? 0,
                  })}
                </span>
                <span className="w-20 text-end text-base font-medium">
                  <Hours minutes={plannedMinutes(points[index] ?? 0)} />
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
