import { useRef } from 'react'
import { MousePointer2, Play, RotateCcw, Square } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { weekdayName } from '@/shared/lib/date'
import {
  EASE_OUT,
  ScrollTrigger,
  gsap,
  prefersReducedMotion,
  useGSAP,
} from '@/shared/lib/motion'
import { cn } from '@/shared/lib/utils'
import { SESSION_SECONDS, TODAY_INDEX, WEEK_DAYS } from '../lib/story'
import { Container } from './Container'

// Sessions already in the week, per day column: [top %, height %] of the day, in area colours.
const EARLIER: readonly (readonly [number, number, string])[][] = [
  [
    [22, 14, 'bg-swatch-violet'],
    [50, 8, 'bg-swatch-teal'],
  ],
  [
    [18, 18, 'bg-swatch-violet'],
    [58, 10, 'bg-swatch-ochre'],
  ],
]
// Where today's session lands in its column.
const SESSION = { top: 30, height: 18 }
const RING = 2 * Math.PI * 26

const clock = (seconds: number) => {
  const whole = Math.round(seconds)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${pad(Math.floor(whole / 3600))}:${pad(Math.floor((whole % 3600) / 60))}:${pad(whole % 60)}`
}

/**
 * Action, shown as it happens: when the section comes into view a short scene plays by itself, like a screen
 * recording. A cursor picks the task and starts the timer, time runs, the timer stops, and the session drops into
 * today's column of the week. It can be played again.
 */
export function Action() {
  const scope = useRef<HTMLElement>(null)
  const scene = useRef<gsap.core.Timeline | null>(null)

  useGSAP(
    () => {
      const root = scope.current
      const readout = root?.querySelector('[data-readout]')
      if (!root || !readout) {
        return
      }
      if (prefersReducedMotion()) {
        readout.textContent = clock(SESSION_SECONDS)
        return
      }
      // How far the cursor must move, from where it rests, to point at the middle of `selector`.
      const offsetTo = (selector: string) => {
        const cursor = root.querySelector('[data-cursor]')
        const target = root.querySelector(selector)
        if (!cursor || !target) {
          return { x: 0, y: 0 }
        }
        const from = cursor.getBoundingClientRect()
        const to = target.getBoundingClientRect()
        const x = Number(gsap.getProperty(cursor, 'x'))
        const y = Number(gsap.getProperty(cursor, 'y'))
        return {
          x: to.left + to.width / 2 - (from.left - x),
          y: to.top + to.height / 2 - (from.top - y),
        }
      }
      const counter = { seconds: 0 }
      const tl = gsap.timeline({ paused: true, defaults: { ease: EASE_OUT } })
      tl.set('[data-session]', { scaleY: 0, transformOrigin: '50% 0%' })
        .set('[data-ring]', { strokeDashoffset: RING })
        .set('[data-icon-stop]', { opacity: 0 })
        .set('[data-icon-play]', { opacity: 1 })
        .set(counter, { seconds: 0 })
        .call(() => {
          readout.textContent = clock(0)
        })
        .fromTo(
          '[data-cursor]',
          { opacity: 0, x: 0, y: 0 },
          {
            opacity: 1,
            x: () => offsetTo('[data-task]').x,
            y: () => offsetTo('[data-task]').y,
            duration: 0.8,
          },
        )
        .to('[data-task]', {
          scale: 1.02,
          duration: 0.15,
          yoyo: true,
          repeat: 1,
        })
        .to('[data-cursor]', {
          x: () => offsetTo('[data-play]').x,
          y: () => offsetTo('[data-play]').y,
          duration: 0.6,
        })
        .to('[data-play]', {
          scale: 0.88,
          duration: 0.1,
          yoyo: true,
          repeat: 1,
        })
        .to('[data-icon-play]', { opacity: 0, duration: 0.15 }, '<')
        .to('[data-icon-stop]', { opacity: 1, duration: 0.15 }, '<')
        .to('[data-cursor]', { opacity: 0, duration: 0.3 })
        .to(
          '[data-ring]',
          { strokeDashoffset: 0, duration: 2.6, ease: 'none' },
          '<',
        )
        .to(
          counter,
          {
            seconds: SESSION_SECONDS,
            duration: 2.6,
            ease: 'none',
            onUpdate: () => {
              readout.textContent = clock(counter.seconds)
            },
          },
          '<',
        )
        .to('[data-play]', {
          scale: 0.88,
          duration: 0.1,
          yoyo: true,
          repeat: 1,
        })
        .to('[data-icon-stop]', { opacity: 0, duration: 0.15 }, '<')
        .to('[data-icon-play]', { opacity: 1, duration: 0.15 }, '<')
        .to('[data-session]', {
          scaleY: 1,
          duration: 0.6,
          ease: 'back.out(1.6)',
        })
        .from('[data-saved]', { opacity: 0, y: 8, duration: 0.3 }, '-=0.2')
      scene.current = tl
      ScrollTrigger.create({
        trigger: root,
        start: 'top 55%',
        once: true,
        onEnter: () => tl.play(0),
      })
    },
    { scope },
  )

  return (
    <section
      ref={scope}
      aria-labelledby="action-title"
      className="border-t border-border"
    >
      <Container className="flex min-h-svh flex-col justify-center gap-12 py-24">
        <div className="flex flex-col gap-4">
          <h2
            id="action-title"
            className="text-[2.25rem] leading-[1.35] font-bold text-balance md:text-[4rem] md:leading-[1.3]"
          >
            {t('landing.story.action.title')}
          </h2>
          <p className="max-w-[40rem] text-lg leading-loose text-foreground/80 md:text-xl">
            {t('landing.story.action.body')}
          </p>
        </div>
        <div
          aria-hidden="true"
          className="relative grid gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
        >
          {/* Today's focus card. */}
          <div className="relative flex flex-col gap-6 rounded-2xl border bg-card p-6">
            <div
              data-task
              className="flex items-center gap-3 rounded-xl bg-background p-4"
            >
              <span className="size-3 rounded-full bg-swatch-teal" />
              <span className="flex flex-col">
                <span className="text-xs text-muted-foreground">
                  {t('landing.story.areas.study')}
                </span>
                <span className="font-medium">{t('landing.story.task')}</span>
              </span>
            </div>
            <div className="flex items-center gap-5">
              <span
                data-play
                className="relative grid size-16 place-items-center"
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
                <span className="grid size-11 place-items-center rounded-full bg-primary text-primary-foreground">
                  <Play
                    data-icon-play
                    className="col-start-1 row-start-1 size-5 fill-current"
                  />
                  <Square
                    data-icon-stop
                    className="col-start-1 row-start-1 size-4 fill-current opacity-0"
                  />
                </span>
              </span>
              <span
                data-readout
                className="font-num text-[2.75rem] leading-none font-medium"
              >
                {clock(SESSION_SECONDS)}
              </span>
            </div>
            <MousePointer2
              data-cursor
              className="pointer-events-none absolute end-6 bottom-6 size-7 fill-foreground text-background opacity-0"
            />
          </div>
          {/* The week as columns of days; today's session lands in its column. */}
          <div className="grid grid-cols-7 gap-2 rounded-2xl border bg-card p-4">
            {WEEK_DAYS.map((day, index) => (
              <div key={day} className="flex flex-col gap-2">
                <span
                  className={cn(
                    'truncate text-center text-xs',
                    index === TODAY_INDEX
                      ? 'font-semibold text-foreground'
                      : 'text-muted-foreground',
                  )}
                >
                  {index === TODAY_INDEX
                    ? t('landing.story.action.today')
                    : weekdayName(day)}
                </span>
                <span
                  className={cn(
                    'relative h-56 rounded-lg md:h-64',
                    index === TODAY_INDEX ? 'bg-accent' : 'bg-muted/60',
                  )}
                >
                  {(EARLIER[index] ?? []).map(([top, height, colour]) => (
                    <span
                      key={top}
                      style={{ top: `${top}%`, height: `${height}%` }}
                      className={cn('absolute inset-x-1 rounded-md', colour)}
                    />
                  ))}
                  {index === TODAY_INDEX ? (
                    <span
                      data-session
                      style={{
                        top: `${SESSION.top}%`,
                        height: `${SESSION.height}%`,
                      }}
                      className="absolute inset-x-1 flex items-start justify-center rounded-md bg-swatch-teal pt-1"
                    >
                      <span
                        data-saved
                        className="font-num text-[0.625rem] text-card"
                      >
                        1:30
                      </span>
                    </span>
                  ) : null}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <Button
            type="button"
            variant="outline"
            className="h-11 gap-2"
            onClick={() => void scene.current?.play(0)}
          >
            <RotateCcw aria-hidden="true" className="size-4" />
            {t('landing.story.action.replay')}
          </Button>
        </div>
      </Container>
    </section>
  )
}
