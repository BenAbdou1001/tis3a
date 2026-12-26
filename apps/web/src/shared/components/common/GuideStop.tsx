import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { prefersReducedMotion } from '@/shared/lib/motion'
import { GuideBar } from './GuideBar'
import { GuideDot } from './GuideDot'

/** Long enough for the dot to reach the logo. */
const HOME_MS = 1600
const SCROLL_DELAY_MS = 200

interface GuideStopProps {
  /** Selector of the control or the block it speaks of. */
  target: string
  title: string
  text: string
  /** Its place among the steps, from 1; left out for a single message. */
  step?: number
  total?: number
  /** The dot goes onto the target, not beside it. */
  onto?: boolean
  /** It is over: the bar leaves and the dot goes back into the logo, then `onHome`. */
  home: boolean
  onHome: () => void
  /** The buttons of the bar. */
  children: ReactNode
}

/** One stop of the guide on a page: the dot beside its target, scrolled into view, and the bar at the end of the page. */
export function GuideStop({
  target,
  title,
  text,
  step,
  total,
  onto,
  home,
  onHome,
  children,
}: GuideStopProps) {
  useEffect(() => {
    if (home) {
      const timer = setTimeout(onHome, HOME_MS)
      return () => clearTimeout(timer)
    }
  }, [home, onHome])

  // The control or the block it speaks of, clear of the bar.
  useEffect(() => {
    if (home) {
      return
    }
    // After the router has put a page just opened back at its top.
    const timer = setTimeout(
      () =>
        document.querySelector(target)?.scrollIntoView({
          block: 'center',
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        }),
      SCROLL_DELAY_MS,
    )
    return () => clearTimeout(timer)
  }, [home, target])

  return (
    <>
      <GuideDot home={home} target={target} onto={onto} />
      {home ? null : (
        <GuideBar
          title={title}
          text={text}
          step={step}
          total={total}
          className="sticky bottom-3"
        >
          {children}
        </GuideBar>
      )}
    </>
  )
}
