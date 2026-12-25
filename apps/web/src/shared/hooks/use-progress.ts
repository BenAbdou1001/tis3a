import { useState } from 'react'
import { gsap, prefersReducedMotion, useGSAP } from '@/shared/lib/motion'

/** From 0 to 1 in `seconds` once `run` is set, then `onDone`; at once when less motion is asked for. */
export function useProgress(
  run: boolean,
  seconds: number,
  onDone?: () => void,
): number {
  const [at, setAt] = useState(0)
  useGSAP(
    () => {
      if (!run) {
        setAt(0)
        return
      }
      if (prefersReducedMotion()) {
        setAt(1)
        onDone?.()
        return
      }
      const clock = { at: 0 }
      gsap.to(clock, {
        at: 1,
        duration: seconds,
        ease: 'sine.inOut',
        onUpdate: () => setAt(clock.at),
        onComplete: onDone,
      })
    },
    { dependencies: [run] },
  )
  return at
}
