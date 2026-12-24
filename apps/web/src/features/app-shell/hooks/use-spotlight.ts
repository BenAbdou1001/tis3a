import { useEffect, useRef, useState } from 'react'

const GLIDE_MS = 460
/** A menu, a panel or a dialog that is open, other than the card of the tour. */
const OPENED = '[data-slot$="-content"][data-state=open]:not([data-tour-card])'
/** Between the control and the edge of the light. */
const PADDING = 6

/**
 * Keeps the `light` element around the control marked `data-tour={name}`, and gliding there from the one before.
 * `target` is that control, `null` while it is not on the page or something is open.
 */
export function useSpotlight(name: string | undefined) {
  const light = useRef<HTMLDivElement>(null)
  const last = useRef<number[] | null>(null)
  // With its name: the control of the step before is never taken for this one.
  const [target, setTarget] = useState<{
    name: string
    element: Element | null
  }>()

  useEffect(() => {
    if (!name) {
      last.current = null
      return
    }
    const isStill = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    let from = last.current
    let since = 0
    let found: Element | null | undefined
    let frame = 0
    // Every frame: the page scrolls, loads and grows under the light.
    const follow = (now: number) => {
      frame = requestAnimationFrame(follow)
      const element = document.querySelector(OPENED)
        ? null
        : document.querySelector(`[data-tour="${name}"]`)
      if (element !== found) {
        found = element
        since = now
        from = last.current
        setTarget({ name, element })
        element?.scrollIntoView({
          block: 'center',
          behavior: isStill ? 'auto' : 'smooth',
        })
      }
      const box = light.current
      if (!box) {
        return
      }
      box.style.opacity = element ? '1' : '0'
      if (!element) {
        last.current = null
        return
      }
      const { left, top, width, height } = element.getBoundingClientRect()
      const to = [
        left - PADDING,
        top - PADDING,
        width + 2 * PADDING,
        height + 2 * PADDING,
      ]
      const time = isStill ? 1 : Math.min(1, (now - since) / GLIDE_MS)
      const eased = 1 - (1 - time) ** 4
      const at = to.map((end, i) => {
        const start = from?.[i] ?? end
        return start + (end - start) * eased
      })
      last.current = at
      const [x, y, w, h] = at
      Object.assign(box.style, {
        left: `${x}px`,
        top: `${y}px`,
        width: `${w}px`,
        height: `${h}px`,
        borderRadius: `calc(${getComputedStyle(element).borderTopLeftRadius} + ${PADDING}px)`,
      })
    }
    frame = requestAnimationFrame(follow)
    return () => cancelAnimationFrame(frame)
  }, [name])

  return { light, target: target?.name === name ? target?.element : null }
}
