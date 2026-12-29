import { useLayoutEffect, useRef } from 'react'
import { canAnimate, play } from '@/shared/lib/animate'
import { inlineSign } from '@/shared/lib/motion'

/**
 * For content that changes in place, as the page under a tab: what is inside comes in again each time `key` changes.
 * With the `order` of what is shown (a tab, a step), it comes from the end when going on and from the start when going
 * back; without, it rises.
 */
export function useReplay<Node extends HTMLElement>(
  key: unknown,
  order?: number,
) {
  const ref = useRef<Node>(null)
  const last = useRef({ key, order })
  useLayoutEffect(() => {
    const previous = last.current
    if (previous.key === key) {
      return
    }
    last.current = { key, order }
    if (!ref.current || !canAnimate()) {
      return
    }
    const way =
      order === undefined || previous.order === undefined
        ? 0
        : Math.sign(order - previous.order)
    const from = way
      ? `translateX(${way * inlineSign() * 16}px)`
      : 'translateY(10px)'
    Array.from(ref.current.children).forEach((child, index) => {
      // A quick second change starts over instead of adding up.
      child.getAnimations?.().forEach((animation) => animation.cancel())
      play(child, [{ opacity: 0, transform: from }, {}], index * 40)
    })
  }, [key, order])
  return ref
}
