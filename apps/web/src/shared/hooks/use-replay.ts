import { useLayoutEffect, useRef } from 'react'
import { canAnimate, play } from '@/shared/lib/animate'

/** For content that changes in place, as the page under a tab: what is inside rises again each time `key` changes. */
export function useReplay<Node extends HTMLElement>(key: unknown) {
  const ref = useRef<Node>(null)
  const last = useRef(key)
  useLayoutEffect(() => {
    if (last.current === key) {
      return
    }
    last.current = key
    if (ref.current && canAnimate()) {
      Array.from(ref.current.children).forEach((child, index) =>
        play(
          child,
          [{ opacity: 0, transform: 'translateY(10px)' }, {}],
          index * 40,
        ),
      )
    }
  }, [key])
  return ref
}
