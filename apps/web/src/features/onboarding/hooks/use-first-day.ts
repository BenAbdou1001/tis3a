import { useRef, useState } from 'react'
import { gsap, prefersReducedMotion, useGSAP } from '@/shared/lib/motion'

interface FirstDayOptions {
  /** Fajr and Isha, once the place is saved; the sun waits for them. */
  day: { from: number; to: number } | null
  /** The minute it is there now. */
  now: number
}

/** The sun crosses the user's day once, then goes back to where it is now. With less motion asked for, it is there at once. */
export function useFirstDay({ day, now }: FirstDayOptions) {
  const film = useRef<gsap.core.Timeline | null>(null)
  const [minute, setMinute] = useState<number | null>(null)
  const [over, setOver] = useState(false)
  useGSAP(
    () => {
      if (!day) {
        return
      }
      // Before Fajr and after Isha it is night: the moon, at the end of the sky.
      const rest = now < day.from || now > day.to ? day.to : now
      const clock = { minute: day.from }
      const onUpdate = () => setMinute(clock.minute)
      film.current = gsap
        .timeline({ onComplete: () => setOver(true) })
        .to(clock, {
          minute: day.to,
          duration: 3.6,
          ease: 'sine.inOut',
          onUpdate,
        })
        .to(
          clock,
          { minute: rest, duration: 0.9, ease: 'power2.inOut', onUpdate },
          '+=0.5',
        )
      if (prefersReducedMotion()) {
        film.current.progress(1)
      }
    },
    { dependencies: [day?.from, day?.to] },
  )
  return { minute, over, skip: () => film.current?.progress(1) }
}
