import { useRef } from 'react'
import { MousePointer2, Play, RotateCcw, Square } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { duration, weekdayName } from '@/shared/lib/date'
import {
  EASE_OUT,
  ScrollTrigger,
  gsap,
  inlineStartOrigin,
  prefersReducedMotion,
  useGSAP,
} from '@/shared/lib/motion'
import { cn } from '@/shared/lib/utils'
import {
  SESSION_INDEX,
  SESSION_SECONDS,
  TODAY_INDEX,
  WEEK_DAYS,
  WEEK_SESSIONS,
} from '../lib/story'
import type { StoryArea } from '../lib/story'
import { Container } from './Container'

const DONE: Record<StoryArea, string> = {
  work: 'bg-swatch-violet/25',
  study: 'bg-swatch-teal/25',
  sport: 'bg-swatch-ochre/25',
}
const PLANNED: Record<StoryArea, string> = {
  work: 'border-swatch-violet/50',
  study: 'border-swatch-teal/50',
  sport: 'border-swatch-ochre/50',
}

const clock = (seconds: number) => {
  const whole = Math.round(seconds)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${pad(Math.floor(whole / 3600))}:${pad(Math.floor((whole % 3600) / 60))}:${pad(whole % 60)}`
}

/**
 * Action, shown as it happens: when the section comes into view a short scene plays by itself, like a screen
 * recording. A cursor picks the task and starts the timer, and the planned session of today fills in the week below as
 * time runs. One panel: the timer is its top bar, the seven days its columns. It can be played again.
 */
export function Action() {
  const scope = useRef<HTMLElement>(null)
  const scene = useRef<gsap.core.Timeline | null>(null)

  useGSAP(
    () => {
      const root = scope.current
      const readout = root?.querySelector('[data-readout]')
      const length = root?.querySelector('[data-length]')
      if (!root || !readout || !length) {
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
      tl.set('[data-fill]', { scaleY: 0, transformOrigin: '50% 100%' })
        .set('[data-line]', { scaleX: 0, transformOrigin: inlineStartOrigin() })
        .set('[data-icon-stop]', { opacity: 0 })
        .set('[data-icon-play]', { opacity: 1 })
        .set(counter, { seconds: 0 })
        .call(() => {
          readout.textContent = clock(0)
          length.textContent = t('landing.story.action.planned')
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
        .to('[data-line]', { scaleX: 1, duration: 2.6, ease: 'none' }, '<')
        .to('[data-fill]', { scaleY: 1, duration: 2.6, ease: 'none' }, '<')
        .to(
          counter,
          {
            seconds: SESSION_SECONDS,
            duration: 2.6,
            ease: 'none',
            onUpdate: () => {
              readout.textContent = clock(counter.seconds)
              // Five minutes at a time, so the small text stays readable.
              length.textContent = duration(
                Math.ceil(counter.seconds / 300) * 5,
              )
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
          scale: 1.06,
          duration: 0.2,
          yoyo: true,
          repeat: 1,
        })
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
      <Container className="flex min-h-svh flex-col justify-center gap-10 py-24">
        <div className="flex flex-col items-start gap-6 md:flex-row md:items-end md:justify-between">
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
          <Button
            type="button"
            variant="outline"
            className="h-11 shrink-0 gap-2"
            onClick={() => void scene.current?.play(0)}
          >
            <RotateCcw aria-hidden="true" className="size-4" />
            {t('landing.story.action.replay')}
          </Button>
        </div>
        <div
          aria-hidden="true"
          className="relative overflow-hidden rounded-2xl border bg-card"
        >
          {/* The timer. */}
          <div className="flex flex-col gap-3 p-4 sm:h-26 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-0">
            <div data-task className="flex items-center gap-4">
              <span className="size-3.5 rounded-full bg-swatch-teal" />
              <span className="flex flex-col">
                <span className="text-sm text-muted-foreground">
                  {t('landing.story.areas.study')}
                </span>
                <span className="text-lg font-semibold md:text-xl">
                  {t('landing.story.task')}
                </span>
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span
                data-readout
                className="font-num text-4xl leading-none font-medium md:text-[2.75rem]"
              >
                {clock(SESSION_SECONDS)}
              </span>
              <span
                data-play
                className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"
              >
                <Play
                  data-icon-play
                  className="col-start-1 row-start-1 size-5 fill-current"
                />
                <Square
                  data-icon-stop
                  className="col-start-1 row-start-1 size-4 fill-current opacity-0"
                />
              </span>
            </div>
          </div>
          <div className="h-[3px] bg-border">
            <div data-line className="h-full bg-swatch-teal" />
          </div>
          {/* The week; below `lg` only the days around today, so the names keep their room. */}
          <div className="grid grid-cols-3 lg:grid-cols-7">
            {WEEK_DAYS.map((day, index) => {
              const today = index === TODAY_INDEX
              const sessions = WEEK_SESSIONS[index] ?? []
              return (
                <div
                  key={day}
                  className={cn(
                    'grid grid-rows-[1.75rem_repeat(3,3.75rem)] gap-2 border-s px-1.5 pt-3 pb-4 first:border-s-0 sm:px-2.5 lg:pt-4 lg:pb-5',
                    index === TODAY_INDEX - 1 && 'max-lg:border-s-0',
                    Math.abs(index - TODAY_INDEX) > 1 && 'max-lg:hidden',
                    today && 'bg-primary/5',
                  )}
                >
                  <span
                    className={cn(
                      'truncate px-2.5 text-sm',
                      today ? 'font-semibold' : 'text-muted-foreground',
                    )}
                  >
                    {today ? t('landing.story.action.today') : weekdayName(day)}
                  </span>
                  {sessions.map(([area, minutes], at) => {
                    const recorded = today && at === SESSION_INDEX
                    return (
                      <span
                        key={`${area}-${minutes ?? 'planned'}`}
                        data-session={recorded ? '' : undefined}
                        className={cn(
                          'relative flex flex-col justify-center overflow-hidden rounded-[0.625rem] border-[1.5px] px-2.5',
                          minutes && !recorded
                            ? ['border-transparent', DONE[area]]
                            : ['bg-card', PLANNED[area]],
                        )}
                      >
                        {recorded ? (
                          <span
                            data-fill
                            className={cn('absolute inset-0', DONE[area])}
                          />
                        ) : null}
                        <span className="relative truncate text-sm font-medium">
                          {t(`landing.story.areas.${area}`)}
                        </span>
                        <span
                          data-length={recorded ? '' : undefined}
                          className={cn(
                            'relative truncate text-xs',
                            minutes
                              ? 'text-foreground/80'
                              : 'text-muted-foreground',
                          )}
                        >
                          {minutes
                            ? duration(minutes)
                            : t('landing.story.action.planned')}
                        </span>
                      </span>
                    )
                  })}
                  {sessions.length === 0 ? (
                    <span className="row-span-3 grid place-items-center text-sm text-muted-foreground">
                      {t('landing.story.action.off')}
                    </span>
                  ) : null}
                </div>
              )
            })}
          </div>
          <MousePointer2
            data-cursor
            className="pointer-events-none absolute end-1/2 bottom-6 size-7 fill-foreground text-background opacity-0"
          />
        </div>
      </Container>
    </section>
  )
}
