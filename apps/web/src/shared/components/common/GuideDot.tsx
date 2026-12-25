import { useEffect, useRef } from 'react'
import { endSide } from '@/shared/lib/locale'
import { prefersReducedMotion } from '@/shared/lib/motion'
import { cn } from '@/shared/lib/utils'
import { useFirstWeekStore } from '@/shared/stores/first-week-store'

const SIZE = 22
/** The dot inside the logo of the top bar. */
const HOME_SIZE = 5
const HOME = '[data-guide="home"] circle'

interface GuideDotProps {
  /** Selector of the control to try next; the dot waits, unseen, while there is none. */
  target: string
  /** It becomes the target (the sun of the day's sky) instead of standing beside it. */
  onto?: boolean
  /** Scrolls a target that the bar covers into view, once. */
  reveal?: boolean
  /** Its work is done: it goes back into the logo and stays there. */
  home?: boolean
}

/** The guide: the logo's blue dot, out on the page, beside the control to try next. The words are in the `GuideBar`. */
export function GuideDot({
  target,
  onto = false,
  reveal = false,
  home = false,
}: GuideDotProps) {
  const inside = onto || home
  const dot = useRef<HTMLSpanElement>(null)
  // Where it is now, so a new target is reached from there.
  const at = useRef<{ x: number; y: number; size: number } | null>(null)

  useEffect(() => {
    let frame = 0
    // Once on a moving target it stays on it.
    let arrived = false
    let revealed = !reveal
    // Every frame: the page scrolls, loads and grows under it.
    const follow = () => {
      frame = requestAnimationFrame(follow)
      const element = document.querySelector(home ? HOME : target)
      const node = dot.current
      if (!node) {
        return
      }
      node.style.opacity = element ? '1' : '0'
      if (!element) {
        return
      }
      const box = element.getBoundingClientRect()
      const bar = document.querySelector('[data-guide-bar]')
      const covered = bar !== null && !bar.contains(element)
      const edge = covered
        ? bar.getBoundingClientRect().top
        : window.innerHeight
      const floor = edge - SIZE
      if (!revealed) {
        revealed = true
        if (covered && box.bottom > edge) {
          element.scrollIntoView({
            block: 'center',
            behavior: prefersReducedMotion() ? 'auto' : 'smooth',
          })
        }
      }
      const to = inside
        ? {
            x: box.left + box.width / 2,
            y: box.top + box.height / 2,
            size: home ? HOME_SIZE : box.width,
          }
        : {
            // The corner where the line ends, clear of the first letters.
            x:
              endSide() === 'left'
                ? Math.max(SIZE, box.left + 6)
                : Math.min(window.innerWidth - SIZE, box.right - 6),
            y: Math.min(floor, Math.max(SIZE, box.top + 6)),
            size: SIZE,
          }
      const from = at.current ?? useFirstWeekStore.getState().sun ?? to
      const pace = arrived || prefersReducedMotion() ? 1 : 0.09
      const now = {
        x: from.x + (to.x - from.x) * pace,
        y: from.y + (to.y - from.y) * pace,
        size: from.size + (to.size - from.size) * pace,
      }
      at.current = now
      arrived ||= onto && Math.hypot(to.x - now.x, to.y - now.y) < 1
      node.style.transform = `translate(${now.x}px, ${now.y}px) translate(-50%, -50%) scale(${now.size / SIZE})`
    }
    frame = requestAnimationFrame(follow)
    return () => {
      cancelAnimationFrame(frame)
      if (at.current) {
        // The guide of the next page goes on from here.
        useFirstWeekStore.getState().setSun(at.current)
      }
    }
  }, [target, onto, reveal, home, inside])

  return (
    <span
      ref={dot}
      aria-hidden="true"
      style={{ width: SIZE, height: SIZE }}
      className="pointer-events-none fixed top-0 left-0 z-40 opacity-0 transition-opacity duration-(--motion-move)"
    >
      {inside ? null : (
        <span className="absolute inset-0 animate-ping rounded-full bg-primary/50 [animation-duration:1.9s] motion-reduce:hidden" />
      )}
      <span
        className={cn(
          'absolute inset-0 rounded-full bg-primary',
          !inside && 'ring-4 ring-card',
        )}
      />
    </span>
  )
}
