import { useRef, useState } from 'react'
import { t } from '@/shared/i18n/t'
import { hm, hmRange } from '@/shared/lib/date'
import {
  gsap,
  inlineSign,
  prefersReducedMotion,
  useGSAP,
} from '@/shared/lib/motion'
import { cn } from '@/shared/lib/utils'
import { toStrip } from '../api/mappers'
import { EXAMPLE_DAY, EXAMPLE_PRAYERS } from '../lib/example-day'
import type { PrayerMark, StripSegment } from '../types'
import { Container } from './Container'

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

// The example day as stops along the walk: its ten blocks, and each gap tagged with the prayer that opens it.
const strip = toStrip(EXAMPLE_DAY)
interface Stop extends StripSegment {
  prayer?: PrayerMark
  block?: (typeof BLOCK_IDS)[number]
}
const STOPS: Stop[] = strip.map((segment, index) => {
  const before = strip.slice(0, index)
  return segment.kind === 'gap'
    ? {
        ...segment,
        prayer: EXAMPLE_PRAYERS[before.filter((s) => s.kind === 'gap').length],
      }
    : {
        ...segment,
        block: BLOCK_IDS[before.filter((s) => s.kind !== 'gap').length],
      }
})
// The width of the whole day, in viewport widths: long blocks feel long, short ones stay readable.
const DAY_VW = 340
const widthOf = (minutes: number) =>
  `${Math.max((minutes / 1440) * DAY_VW, 9)}vw`

/**
 * Rhythm: held while the day goes by sideways, from midnight to midnight. A needle in the middle reads the hour; the
 * prayers stand where they cut the day, and every block can be tapped to make it focus or rest.
 */
export function Rhythm() {
  const scope = useRef<HTMLElement>(null)
  const [kinds, setKinds] = useState(() => STOPS.map((stop) => stop.kind))

  useGSAP(
    () => {
      const root = scope.current
      const track = root?.querySelector<HTMLElement>('[data-track]')
      const clock = root?.querySelector('[data-now]')
      if (!root || !track) {
        return
      }
      const reduced = prefersReducedMotion()
      const travel = () =>
        track.scrollWidth - (track.parentElement?.clientWidth ?? 0)
      gsap.to(track, {
        x: () => -inlineSign() * travel(),
        ease: 'none',
        scrollTrigger: {
          trigger: root,
          start: 'top top',
          end: 'bottom bottom',
          scrub: reduced ? true : 0.4,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (clock) {
              clock.textContent = hm(Math.round((self.progress * 1440) / 5) * 5)
            }
          },
        },
      })
    },
    { scope },
  )

  return (
    <section
      ref={scope}
      aria-labelledby="rhythm-title"
      className="relative h-[400svh] border-t border-border"
    >
      <div className="sticky top-0 flex h-svh flex-col justify-center gap-10 overflow-clip">
        <Container className="flex flex-col gap-4">
          <h2
            id="rhythm-title"
            className="text-[2.25rem] leading-[1.35] font-bold text-balance md:text-[4rem] md:leading-[1.3]"
          >
            {t('landing.story.rhythm.title')}
          </h2>
          <p className="max-w-[40rem] text-lg leading-loose text-foreground/80 md:text-xl">
            {t('landing.story.rhythm.body')}
          </p>
        </Container>
        <div className="relative">
          {/* The hour under the needle. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-[-2.5rem] start-1/2 z-10 flex w-px flex-col items-center bg-foreground"
          >
            <span
              data-now
              className="font-num -mt-1 -translate-y-full rounded-full bg-foreground px-2.5 py-0.5 text-sm text-background"
            >
              00:00
            </span>
            <span className="mt-auto size-3 translate-y-1/2 rounded-full bg-primary" />
          </div>
          <div className="overflow-hidden ps-[50vw]">
            <ol
              data-track
              className="flex w-max items-stretch gap-1.5 pe-[50vw]"
            >
              {STOPS.map((stop, index) => {
                const end = stop.start + stop.grow
                if (stop.kind === 'gap') {
                  return (
                    <li
                      key={stop.start}
                      style={{ width: widthOf(stop.grow) }}
                      className="flex h-48 flex-col items-center justify-end gap-1 border-x border-foreground/60 pb-3 md:h-60"
                    >
                      <span className="text-xl font-bold md:text-2xl">
                        {stop.prayer ? t(`prayers.${stop.prayer.id}`) : null}
                      </span>
                      <span className="font-num text-sm text-muted-foreground">
                        {stop.prayer?.time}
                      </span>
                    </li>
                  )
                }
                const kind = kinds[index] === 'focus' ? 'focus' : 'rest'
                return (
                  <li key={stop.start} style={{ width: widthOf(stop.grow) }}>
                    <button
                      type="button"
                      aria-pressed={kind === 'focus'}
                      onClick={() =>
                        setKinds((current) =>
                          current.map((value, at) =>
                            at === index
                              ? value === 'focus'
                                ? 'rest'
                                : 'focus'
                              : value,
                          ),
                        )
                      }
                      className={cn(
                        'flex h-48 w-full flex-col items-start justify-between rounded-2xl p-4 text-start transition-colors duration-200 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none md:h-60 md:p-5',
                        kind === 'focus'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-foreground',
                      )}
                    >
                      <span className="text-sm font-semibold md:text-base">
                        {t(`landing.story.rhythm.${kind}`)}
                      </span>
                      <span className="flex flex-col gap-0.5">
                        <span className="text-sm md:text-base">
                          {stop.block ? t(`blocks.${stop.block}`) : null}
                        </span>
                        <span className="font-num text-xs opacity-80">
                          {hmRange(stop.start, end)}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </div>
        </div>
        <Container>
          <p className="text-sm text-muted-foreground">
            {t('landing.story.rhythm.hint')}
          </p>
        </Container>
      </div>
    </section>
  )
}
