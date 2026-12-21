import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { Draggable } from 'gsap/Draggable'
import { InertiaPlugin } from 'gsap/InertiaPlugin'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { DIRECTION, getLocale } from './locale'

// The one place GSAP is set up (the landing story and the onboarding intro). Plugins register in the browser only:
// the server renders the resting frames and never runs a tween; every tween lives inside `useGSAP` (client only).
if (typeof window !== 'undefined') {
  gsap.registerPlugin(
    useGSAP,
    ScrollTrigger,
    Draggable,
    InertiaPlugin,
    MotionPathPlugin,
  )
}

/** The brand's ease-out for state changes (ui-brand.md §7), as a GSAP ease. */
export const EASE_OUT = 'power3.out'

/** Whether the visitor asked for less motion: then every scene shows its finished frame. */
export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** +1 left to right, -1 right to left: multiplies an `x` so a move toward the inline end works in both directions. */
export const inlineSign = () => (DIRECTION[getLocale()] === 'rtl' ? -1 : 1)

/** The transform origin at the inline start ("grows from where reading starts"). */
export const inlineStartOrigin = () =>
  inlineSign() === -1 ? 'right center' : 'left center'

export { Draggable, gsap, ScrollTrigger, useGSAP }
