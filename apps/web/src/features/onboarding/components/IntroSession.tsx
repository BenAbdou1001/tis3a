import { useRef } from 'react'
import { Play } from 'lucide-react'
import { t } from '@/shared/i18n/t'
import { duration, weekdayName } from '@/shared/lib/date'
import {
  EASE_OUT,
  gsap,
  inlineStartOrigin,
  prefersReducedMotion,
  useGSAP,
} from '@/shared/lib/motion'
import { cn } from '@/shared/lib/utils'
import { Notebook } from './IntroArt'

// A Saturday-to-Friday week of example days (names only), and today in the middle of it.
const WEEK = [
  '2026-12-19',
  '2026-12-20',
  '2026-12-21',
  '2026-12-22',
  '2026-12-23',
  '2026-12-24',
  '2026-12-25',
]
const TODAY = 2
// Sessions already in the week, as [start %, width %] of the day row: earlier days have some, later days none yet.
const EARLIER: readonly (readonly [number, number])[][] = [
  [
    [14, 18],
    [52, 10],
  ],
  [
    [20, 12],
    [40, 16],
    [70, 8],
  ],
]
const SESSION_SECONDS = 90 * 60
const RING = 2 * Math.PI * 26

const clock = (seconds: number) => {
  const whole = Math.round(seconds)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${pad(Math.floor(whole / 3600))}:${pad(Math.floor((whole % 3600) / 60))}:${pad(whole % 60)}`
}

/** Scene 3: a task, the timer running, and the session landing in the week by itself. */
export function IntroSession() {
  const scope = useRef<HTMLDivElement>(null)
  const readout = useRef<HTMLSpanElement>(null)

  useGSAP(
    () => {
      const node = readout.current
      if (!node) {
        return
      }
      if (prefersReducedMotion()) {
        node.textContent = clock(SESSION_SECONDS)
        return
      }
      const counter = { seconds: 0 }
      const tl = gsap.timeline({ defaults: { ease: EASE_OUT } })
      tl.from('[data-task]', { y: 14, opacity: 0, duration: 0.45 })
        .from('[data-row]', { opacity: 0, duration: 0.3, stagger: 0.05 }, '<')
        .to('[data-play]', {
          scale: 0.86,
          duration: 0.12,
          yoyo: true,
          repeat: 1,
        })
        .fromTo(
          '[data-ring]',
          { strokeDashoffset: RING },
          { strokeDashoffset: 0, duration: 2.4, ease: 'none' },
        )
        .fromTo(
          '[data-line]',
          { strokeDashoffset: 1 },
          { strokeDashoffset: 0, duration: 0.6, stagger: 0.6, ease: 'none' },
          '<',
        )
        .fromTo(
          '[data-pen]',
          { x: -26, y: -46 },
          { x: 0, y: 0, duration: 2.4, ease: 'none' },
          '<',
        )
        .to(
          counter,
          {
            seconds: SESSION_SECONDS,
            duration: 2.4,
            ease: 'none',
            onUpdate: () => {
              node.textContent = clock(counter.seconds)
            },
          },
          '<',
        )
        // Stopped: the session becomes a block in today's row.
        .from('[data-session]', {
          scaleX: 0,
          transformOrigin: inlineStartOrigin(),
          duration: 0.6,
        })
        .from('[data-saved]', { opacity: 0, y: 6, duration: 0.3 }, '-=0.2')
    },
    { scope },
  )

  return (
    <div ref={scope} className="flex w-full flex-col gap-6">
      <div className="flex items-center gap-5 sm:gap-8">
        <Notebook />
        <div
          data-task
          aria-hidden="true"
          className="flex items-center gap-4 rounded-2xl border bg-background p-4 sm:w-64 sm:shrink-0"
        >
          <span
            data-play
            className="relative grid size-16 shrink-0 place-items-center"
          >
            <svg
              viewBox="0 0 60 60"
              className="absolute inset-0 size-full -rotate-90"
            >
              <circle
                cx={30}
                cy={30}
                r={26}
                fill="none"
                strokeWidth={4}
                className="stroke-muted"
              />
              <circle
                data-ring
                cx={30}
                cy={30}
                r={26}
                fill="none"
                strokeWidth={4}
                strokeLinecap="round"
                strokeDasharray={RING}
                strokeDashoffset={0}
                className="stroke-swatch-teal"
              />
            </svg>
            <Play className="size-5 fill-current" />
          </span>
          <span className="flex min-w-0 flex-col gap-1">
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="size-2 rounded-full bg-swatch-teal" />
              {t('onboarding.intro.points.areas.study')}
            </span>
            <span className="truncate text-sm font-medium">
              {t('onboarding.intro.session.task')}
            </span>
            <span ref={readout} className="font-num text-xl font-medium">
              {clock(SESSION_SECONDS)}
            </span>
          </span>
        </div>
      </div>
      <ul aria-hidden="true" className="flex w-full flex-col gap-1.5">
        {WEEK.map((day, index) => (
          <li
            key={day}
            data-row
            className={cn(
              'flex items-center gap-3 text-xs',
              index === TODAY
                ? 'font-semibold text-foreground'
                : 'text-muted-foreground',
            )}
          >
            <span className="w-16 shrink-0">{weekdayName(day)}</span>
            <span className="relative h-5 flex-1 rounded bg-muted/60">
              {(EARLIER[index] ?? []).map(([start, width]) => (
                <span
                  key={start}
                  style={{ insetInlineStart: `${start}%`, width: `${width}%` }}
                  className="absolute inset-y-0 rounded bg-swatch-violet/70"
                />
              ))}
              {index === TODAY ? (
                <span
                  data-session
                  style={{ insetInlineStart: '30%', width: '22%' }}
                  className="absolute inset-y-0 rounded bg-swatch-teal"
                />
              ) : null}
            </span>
            {index === TODAY ? (
              <span data-saved className="w-16 shrink-0 text-end">
                {duration(90)}
              </span>
            ) : (
              <span className="w-16 shrink-0" />
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
