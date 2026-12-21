import { Fragment, useRef } from 'react'
import { t } from '@/shared/i18n/t'
import {
  EASE_OUT,
  gsap,
  inlineStartOrigin,
  prefersReducedMotion,
  useGSAP,
} from '@/shared/lib/motion'
import { cn } from '@/shared/lib/utils'
import { DEMO_DAY, DEMO_PRAYER_AFTER } from '../lib/demo'
import { SkyArc } from './IntroArt'
import type { DemoBlockKind } from '../lib/demo'

const BLOCK_IDS = [
  'before_fajr',
  'after_fajr',
  'before_dhuhr',
  'after_dhuhr',
  'before_asr',
  'after_asr',
  'before_maghrib',
  'after_maghrib',
  'before_isha',
  'after_isha',
] as const

/** Scene 2: the day unrolls, the five prayers cut it into blocks, and each block is focus or rest; a tap switches one. */
export function IntroDay({
  kinds,
  onToggle,
}: {
  kinds: readonly DemoBlockKind[]
  onToggle: (block: number) => void
}) {
  const scope = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      if (prefersReducedMotion()) {
        return
      }
      const tl = gsap.timeline({ defaults: { ease: EASE_OUT } })
      // The day unrolls from where reading starts, then each prayer drops in and opens its gap.
      tl.from('[data-strip]', {
        scaleX: 0,
        transformOrigin: inlineStartOrigin(),
        duration: 1,
      })
        .from(
          '[data-prayer]',
          { y: -10, opacity: 0, duration: 0.35, stagger: 0.16 },
          '-=0.5',
        )
        .from('[data-gap]', { width: 0, duration: 0.35, stagger: 0.16 }, '<')
        .from('[data-legend]', { opacity: 0, duration: 0.3 })
      // The sun crosses the day from Fajr to Isha, then the moon comes out.
      gsap
        .timeline({ delay: 0.3 })
        .from('[data-sky]', { opacity: 0, duration: 0.3 })
        .to('[data-sun]', {
          motionPath: {
            path: '#intro-arc',
            align: '#intro-arc',
            alignOrigin: [0.5, 0.5],
          },
          duration: 2.6,
          ease: 'sine.inOut',
        })
        .to('[data-sun]', { opacity: 0, scale: 0.4, duration: 0.3 })
        .from('[data-moon]', { opacity: 0, y: 8, duration: 0.4 }, '-=0.1')
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex w-full flex-col gap-4">
      {/* The sky runs the same way as the day: from the reading start. */}
      <div data-sky className="rtl:-scale-x-100">
        <SkyArc />
      </div>
      <div
        data-strip
        className="mt-8 flex h-28 w-full items-stretch gap-0.5 sm:h-32"
      >
        {DEMO_DAY.map((block, index) => {
          const kind = kinds[index] ?? block.kind
          const prayer = DEMO_PRAYER_AFTER[index]
          const name = t(`blocks.${BLOCK_IDS[index] ?? 'after_isha'}`)
          return (
            <Fragment key={BLOCK_IDS[index]}>
              <button
                type="button"
                aria-pressed={kind === 'focus'}
                aria-label={t('onboarding.intro.day.toggle', {
                  block: name,
                  kind: t(`onboarding.intro.day.legend.${kind}`),
                })}
                onClick={() => onToggle(index)}
                style={{ flexGrow: block.minutes }}
                className={cn(
                  'min-w-2 basis-0 rounded-md transition-colors duration-200 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
                  kind === 'focus'
                    ? 'bg-primary hover:bg-primary/85'
                    : 'bg-muted hover:bg-muted-foreground/30',
                )}
              />
              {prayer ? (
                <span
                  data-gap
                  aria-hidden="true"
                  className="relative w-3 shrink-0 sm:w-4"
                >
                  <span
                    data-prayer
                    className="absolute -top-7 left-1/2 -translate-x-1/2 text-xs font-semibold whitespace-nowrap"
                  >
                    {t(`prayers.${prayer}`)}
                  </span>
                  <span className="absolute inset-x-1/2 inset-y-0 w-px bg-foreground" />
                </span>
              ) : null}
            </Fragment>
          )
        })}
      </div>
      <p
        data-legend
        aria-hidden="true"
        className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground"
      >
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-primary" />
          {t('onboarding.intro.day.legend.focus')}
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-sm bg-muted" />
          {t('onboarding.intro.day.legend.rest')}
        </span>
        <span className="flex items-center gap-2">
          <span className="h-3 w-px bg-foreground" />
          {t('onboarding.intro.day.legend.gap')}
        </span>
      </p>
    </div>
  )
}
