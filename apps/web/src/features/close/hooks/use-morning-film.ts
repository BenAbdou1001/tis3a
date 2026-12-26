import { useRef, useState } from 'react'
import { gsap, prefersReducedMotion, useGSAP } from '@/shared/lib/motion'
import { skyHours } from '@/shared/lib/sky'
import type { MorningDay } from '../types'

/** `night`: yesterday, or an empty sky; it waits at `open` and `note`; `sealed`: yesterday was just closed. */
export type MorningPart =
  'night' | 'open' | 'note' | 'sealed' | 'dawn' | 'landing'

interface MorningFilmOptions {
  day: MorningDay
  part: MorningPart
  /** The night has yesterday's work to show. */
  hasNight: boolean
  onPart: (part: MorningPart) => void
  onEnd: () => void
}

const NIGHT_S = 2.3
const EMPTY_NIGHT_S = 0.6
const SEALED_S = 1.3
/** The greeting stays readable once the sun has stopped. */
const HOLD_S = 1.4
const FLIGHT_S = 0.95
const STAGGER_S = 0.055

/** The motion of the first morning: the night passes, the sun climbs to now (`minute`), then the sky comes down as the day's rows. */
export function useMorningFilm({
  day,
  part,
  hasNight,
  onPart,
  onEnd,
}: MorningFilmOptions) {
  // The dialog mounts its content after this hook has run: the motion waits for the element itself.
  const [root, setRoot] = useState<HTMLDivElement | null>(null)
  const sky = useRef<HTMLDivElement>(null)
  const from = skyHours({ prayers: day.prayers, sessions: day.plan }).from
  const [minute, setMinute] = useState(from)

  useGSAP(
    () => {
      if (!root) {
        return
      }
      const still = prefersReducedMotion()
      if (part === 'night') {
        gsap.delayedCall(hasNight ? NIGHT_S : EMPTY_NIGHT_S, onPart, ['dawn'])
      } else if (part === 'sealed') {
        gsap.delayedCall(SEALED_S, onPart, ['dawn'])
      } else if (part === 'dawn') {
        const clock = { minute: from }
        gsap
          .timeline()
          .to(clock, {
            minute: day.minute,
            duration: still ? 0 : 2.2,
            delay: still ? 0 : 0.6,
            ease: 'sine.inOut',
            onUpdate: () => setMinute(clock.minute),
          })
          .call(still ? onEnd : onPart, still ? [] : ['landing'], `+=${HOLD_S}`)
      } else if (part === 'landing') {
        land(root, sky.current, day, onEnd)
      }
    },
    { dependencies: [root, part] },
  )

  return { setRoot, sky, minute }
}

/** Each prayer and each area leaves its place on the arc and lands on its row of Today, which shows as it arrives. */
function land(
  root: HTMLDivElement,
  sky: HTMLDivElement | null,
  day: MorningDay,
  onEnd: () => void,
) {
  const list = document.querySelector('[data-day]')
  // On phones the day stands below the timer.
  if (list && list.getBoundingClientRect().bottom > window.innerHeight) {
    list.scrollIntoView({ block: 'start' })
  }
  const timeline = gsap.timeline({ onComplete: onEnd })
  // The dim layer of the dialog goes with the sky: the page is under them.
  const dim = root.parentElement?.previousElementSibling
  timeline.to([sky, dim], { autoAlpha: 0, duration: 0.4 }, 0)

  let index = 0
  for (const row of list?.children ?? []) {
    const { block, prayer } = (row as HTMLElement).dataset
    const planned = day.plan.find((entry) => entry.block === block)
    const start = root.querySelector(
      prayer
        ? `[data-sky-prayer="${prayer}"]`
        : `[data-sky-session="${planned?.start}"]`,
    )
    // A prayer lands as its dot, a block as its whole row.
    const end = prayer ? row.firstElementChild : row
    if (!start || !end) {
      timeline.from(
        row,
        { autoAlpha: 0, duration: 0.4, clearProps: 'opacity,visibility' },
        FLIGHT_S,
      )
      continue
    }
    const a = start.getBoundingClientRect()
    const b = end.getBoundingClientRect()
    const flyer = document.createElement('div')
    flyer.className = 'absolute top-0 left-0 rounded-xl'
    flyer.style.width = `${b.width}px`
    flyer.style.height = `${b.height}px`
    flyer.style.transformOrigin = '0 0'
    // It leaves in the colour of the arc and takes the one of its row on the way.
    flyer.style.backgroundColor = getComputedStyle(start).color
    flyer.style.transition = `background-color ${FLIGHT_S}s`
    const color = getComputedStyle(
      (prayer ? end : row.querySelector('button > span')) ?? row,
    ).backgroundColor
    root.append(flyer)
    const at = index * STAGGER_S
    index += 1
    // A line of the arc leaves as a short bar from its middle.
    const width = Math.min(a.width, 56)
    const height = Math.min(a.height, 14)
    timeline
      .call(
        () => {
          flyer.style.backgroundColor = color
        },
        undefined,
        at + 0.01,
      )
      .fromTo(
        flyer,
        {
          x: a.left + (a.width - width) / 2,
          y: a.top + (a.height - height) / 2,
          scaleX: width / b.width,
          scaleY: height / b.height,
        },
        {
          x: b.left,
          y: b.top,
          scaleX: 1,
          scaleY: 1,
          duration: FLIGHT_S,
          ease: 'power3.inOut',
        },
        at,
      )
      .from(
        row,
        { autoAlpha: 0, duration: 0.25, clearProps: 'opacity,visibility' },
        at + FLIGHT_S - 0.1,
      )
      .to(flyer, { autoAlpha: 0, duration: 0.25 }, at + FLIGHT_S)
  }
}
