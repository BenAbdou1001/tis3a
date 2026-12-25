import { useRef, useState } from 'react'
import {
  EASE_OUT,
  gsap,
  prefersReducedMotion,
  useGSAP,
} from '@/shared/lib/motion'
import { skyHours } from '@/shared/lib/sky'
import type { ClosePreview } from '../types'

interface DayFilmOptions {
  day: ClosePreview
  /** Where the button that opened the sky stands: the sky grows out of it. */
  from: { x: number; y: number }
  seconds: number
  /** Once closed, the sky shrinks into the share image. */
  closed: boolean
}

/**
 * The motion of the closing sky: it opens, the sun crosses the day (`minute`), and once closed it shrinks into the share image. With
 * less motion asked for, each part starts at its end.
 */
export function useDayFilm({ day, from, seconds, closed }: DayFilmOptions) {
  // The dialog mounts its content after this hook has run: the motion waits for the element itself.
  const [root, setRoot] = useState<HTMLDivElement | null>(null)
  const sky = useRef<HTMLDivElement>(null)
  const film = useRef<gsap.core.Timeline | null>(null)
  const [hours] = useState(() => skyHours(day))
  const [minute, setMinute] = useState(() =>
    prefersReducedMotion() ? hours.to : hours.from,
  )

  useGSAP(
    () => {
      if (!root || prefersReducedMotion()) {
        return
      }
      const clock = { minute: hours.from }
      film.current = gsap
        .timeline()
        .fromTo(
          sky.current,
          { clipPath: `circle(0% at ${from.x}px ${from.y}px)` },
          {
            clipPath: `circle(150% at ${from.x}px ${from.y}px)`,
            duration: 0.8,
            ease: 'power2.inOut',
            clearProps: 'clipPath',
          },
        )
        .to(
          clock,
          {
            minute: hours.to,
            duration: seconds,
            ease: 'sine.inOut',
            onUpdate: () => setMinute(clock.minute),
          },
          '-=0.2',
        )
    },
    { dependencies: [root] },
  )

  useGSAP(
    () => {
      const layer = sky.current
      const card = root?.querySelector('figure')
      if (!closed || !layer || !card) {
        return
      }
      const big = layer.querySelector('[data-sky]')
      if (prefersReducedMotion() || !big) {
        gsap.set(layer, { autoAlpha: 0 })
        return
      }
      const c = card.getBoundingClientRect()
      const b = big.getBoundingClientRect()
      const scale = c.width / b.width
      gsap
        .timeline({ defaults: { duration: 0.9, ease: EASE_OUT } })
        .fromTo(
          layer,
          { clipPath: 'inset(0px 0px 0px 0px round 0px)' },
          {
            clipPath: `inset(${c.top}px ${window.innerWidth - c.right}px ${window.innerHeight - c.bottom}px ${c.left}px round 12px)`,
          },
        )
        // The arc lands in the middle of the image.
        .to(
          big,
          {
            x: c.left - b.left,
            y: c.top + (c.height - b.height * scale) / 2 - b.top,
            scale,
            transformOrigin: '0 0',
          },
          0,
        )
        .to(layer, { autoAlpha: 0, duration: 0.25 })
    },
    { dependencies: [root, closed] },
  )

  return {
    setRoot,
    sky,
    minute,
    over: minute >= hours.to,
    skip: () => film.current?.progress(1),
  }
}
