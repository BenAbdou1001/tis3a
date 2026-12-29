import { useState } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { GuideDot } from '@/shared/components/common/GuideDot'
import { PointsRing } from '@/shared/components/common/PointsRing'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { t } from '@/shared/i18n/t'
import { duration, weekdayName } from '@/shared/lib/date'
import { gsap, useGSAP } from '@/shared/lib/motion'
import { weekRing } from '@/shared/lib/ring'
import { SWATCH_FILL } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import { loggedBefore } from '../lib/recap'
import type { Recap } from '../types'
import { DayLine } from './DayLine'

interface WeekFilmProps {
  recap: Recap
  title: string
  /** Every week after the first one passes quicker. */
  fast: boolean
  /** The ring leaves for its place on the page: the page must be there to see. */
  onLand: () => void
  onEnd: () => void
}

/** Seconds of each part; `FAST` times the pace after the first review. */
const FAST = 1 / 0.62
const INTRO_S = 1.2
const EMPTY_DAY_S = 0.52
const FLY_S = 0.48
const FILL_S = 0.52
const TOTAL_S = 0.9
const LAND_S = 1

/**
 * The week replayed: each day brings its line and its work, the work flies into the nine points, then the ring takes its
 * place on the page (`[data-recap-ring]`).
 */
export function WeekFilm({ recap, title, fast, onLand, onEnd }: WeekFilmProps) {
  // The dialog mounts its content after this hook has run: the motion waits for the element itself.
  const [root, setRoot] = useState<HTMLDivElement | null>(null)
  /** -1 before the first day; past the last one, the total. */
  const [day, setDay] = useState(-1)
  const [logged, setLogged] = useState(() => loggedBefore(recap, 0))
  const [landing, setLanding] = useState(false)
  const last = recap.days.length
  const current = recap.days[day]

  useGSAP(
    () => {
      if (!root) {
        return
      }
      const timeline = gsap
        .timeline({
          onComplete: () => (day < last ? setDay(day + 1) : setLanding(true)),
        })
        .timeScale(fast ? FAST : 1)
      const rest = (seconds: number) => timeline.to({}, { duration: seconds })
      if (!current) {
        rest(day < 0 ? INTRO_S : TOTAL_S)
        return
      }
      if (!current.areas.length) {
        rest(EMPTY_DAY_S)
        return
      }
      const now = loggedBefore(recap, day)
      const points = recap.areas.flatMap(({ id, points: count }) =>
        Array.from({ length: count }, () => id),
      )
      const slots = root.querySelectorAll('[data-ring] svg > g')
      const ring = root.querySelector('[data-ring]')
      current.areas.forEach((area, index) => {
        const at = (current.note ? 0.9 : 0.65) + index * 0.17
        const pill = root.querySelector(`[data-pill="${area.id}"]`)
        const plan = recap.areas.find(({ id }) => id === area.id)
        const had = now[area.id] ?? 0
        const count = plan?.points ?? 0
        const level = plan?.plannedMinutes
          ? Math.floor((had / plan.plannedMinutes) * count)
          : 0
        // Work outside the plan has no point of its own: it goes to the middle.
        const slot =
          slots[points.indexOf(area.id) + Math.min(level, count - 1)] ?? ring
        if (pill && slot) {
          const a = pill.getBoundingClientRect()
          const b = slot.getBoundingClientRect()
          timeline
            .to(
              pill,
              {
                x: b.x + b.width / 2 - a.x - a.width / 2,
                y: b.y + b.height / 2 - a.y - a.height / 2,
                scale: 0.22,
                duration: FLY_S,
                ease: 'power2.inOut',
              },
              at,
            )
            .to(pill, { autoAlpha: 0, duration: 0.12 }, at + FLY_S - 0.08)
        }
        // Its own object: GSAP keeps its cache on what it moves.
        const filled = { minutes: had }
        timeline.to(
          filled,
          {
            minutes: had + area.minutes,
            duration: FILL_S,
            ease: 'sine.inOut',
            onUpdate: () =>
              setLogged((all) => ({ ...all, [area.id]: filled.minutes })),
          },
          at + FLY_S * 0.7,
        )
      })
      rest(current.note ? 0.62 : 0.3)
    },
    { dependencies: [root, day], revertOnUpdate: true },
  )

  useGSAP(
    () => {
      if (!root || !landing) {
        return
      }
      onLand()
      const ring = root.querySelector('[data-ring]')
      const place = document.querySelector('[data-recap-ring]')
      if (!ring || !place) {
        onEnd()
        return
      }
      const a = ring.getBoundingClientRect()
      const b = place.getBoundingClientRect()
      gsap.set('[data-slot="dialog-overlay"]', { autoAlpha: 0 })
      gsap.to(root.querySelectorAll('[data-film-text]'), {
        autoAlpha: 0,
        duration: 0.35,
      })
      gsap.to(ring, {
        x: b.x - a.x,
        y: b.y - a.y,
        scale: b.width / a.width,
        transformOrigin: '0 0',
        duration: LAND_S,
        ease: 'power3.inOut',
        onComplete: onEnd,
      })
    },
    { dependencies: [root, landing] },
  )

  const skip = () => {
    setLogged(loggedBefore(recap, last))
    setDay(last)
  }

  return (
    <Dialog open onOpenChange={skip}>
      <DialogContent
        showCloseButton={false}
        // The page takes the focus itself.
        onCloseAutoFocus={(event) => event.preventDefault()}
        className="top-0 left-0 block h-dvh max-w-none translate-none overflow-hidden rounded-none! border-0 bg-transparent! p-0 shadow-none data-[state=open]:animate-none! sm:max-w-none"
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <DialogDescription className="sr-only">
          {t('wrapup.film.description')}
        </DialogDescription>
        <div
          ref={setRoot}
          className={cn(
            'absolute inset-0 text-foreground transition-colors duration-700',
            landing ? 'bg-transparent' : 'theme-dark bg-background',
          )}
        >
          <div className="mx-auto flex h-full w-[min(45rem,90vw)] flex-col items-center justify-center gap-3.5">
            <PointsRing
              points={weekRing(
                recap.areas.map((area) => ({
                  ...area,
                  loggedMinutes: logged[area.id] ?? 0,
                })),
              )}
              label={t('wrapup.ring', {
                done: duration(recap.loggedMinutes),
                total: duration(recap.plannedMinutes),
              })}
              className="w-[min(22rem,42dvh,74vw)] shrink-0"
            >
              <span className="text-3xl font-semibold tabular-nums sm:text-[2.6rem]">
                {duration(Object.values(logged).reduce((a, b) => a + b, 0))}
              </span>
            </PointsRing>
            <div
              data-film-text
              key={day}
              className="mt-3.5 flex min-h-29 animate-in flex-col items-center gap-1 text-center fade-in-0 slide-in-from-bottom-2"
            >
              <p className="text-2xl font-medium sm:text-[28px]">
                {current
                  ? weekdayName(current.date)
                  : day < 0
                    ? title
                    : t('wrapup.film.total', {
                        length: duration(recap.loggedMinutes),
                      })}
              </p>
              {current?.note ? (
                <p className="hang-quotes text-lg text-balance opacity-85">
                  «{current.note}»
                </p>
              ) : null}
              {day < 0 ? (
                <p className="text-lg opacity-85">
                  {t('wrapup.film.hint', {
                    days: t('wrapup.days', { count: last }),
                  })}
                </p>
              ) : null}
            </div>
            <div
              data-film-text
              className="flex min-h-11 flex-wrap justify-center gap-2"
            >
              {current?.areas.map((area) => (
                <span
                  key={`${day}-${area.id}`}
                  data-pill={area.id}
                  className={cn(
                    'z-10 flex min-h-11 animate-in items-center gap-2 rounded-full px-4.5 whitespace-nowrap fade-in-0 slide-in-from-bottom-2',
                    SWATCH_FILL[area.swatch],
                  )}
                >
                  <Dot swatch={area.swatch} />
                  {area.name} {duration(area.minutes)}
                </span>
              ))}
            </div>
            <div data-film-text className="w-full">
              <DayLine days={recap.days} active={day} />
            </div>
            <div data-film-text>
              <Button
                type="button"
                variant="ghost"
                className={cn('min-h-11', day >= last && 'invisible')}
                onClick={skip}
              >
                {t('wrapup.film.skip')}
              </Button>
            </div>
          </div>
          {landing || day >= last ? null : (
            <GuideDot onto target={`[data-film-day="${Math.max(day, 0)}"]`} />
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
