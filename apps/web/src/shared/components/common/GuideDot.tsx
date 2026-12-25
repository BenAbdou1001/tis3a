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
  /** Its work is done: it goes back into the logo and stays there. */
  home?: boolean
}

/** The guide: the logo's blue dot, out on the page, beside the control to try next. The words are in the `GuideBar`. */
export function GuideDot({ target, home = false }: GuideDotProps) {
  const dot = useRef<HTMLSpanElement>(null)
  // Where it is now, so a new target is reached from there.
  const at = useRef<{ x: number; y: number; size: number } | null>(null)

  useEffect(() => {
    let frame = 0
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
      const floor =
        bar && !bar.contains(element)
          ? bar.getBoundingClientRect().top - SIZE
          : window.innerHeight - SIZE
      const to = home
        ? {
            x: box.left + box.width / 2,
            y: box.top + box.height / 2,
            size: HOME_SIZE,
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
      const pace = prefersReducedMotion() ? 1 : 0.09
      const now = {
        x: from.x + (to.x - from.x) * pace,
        y: from.y + (to.y - from.y) * pace,
        size: from.size + (to.size - from.size) * pace,
      }
      at.current = now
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
  }, [target, home])

  return (
    <span
      ref={dot}
      aria-hidden="true"
      style={{ width: SIZE, height: SIZE }}
      className="pointer-events-none fixed top-0 left-0 z-40 opacity-0 transition-opacity duration-(--motion-move)"
    >
      {home ? null : (
        <span className="absolute inset-0 animate-ping rounded-full bg-primary/50 [animation-duration:1.9s] motion-reduce:hidden" />
      )}
      <span
        className={cn(
          'absolute inset-0 rounded-full bg-primary',
          !home && 'ring-4 ring-card',
        )}
      />
    </span>
  )
}
