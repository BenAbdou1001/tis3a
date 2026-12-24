import { useLayoutEffect, useRef } from 'react'
import { canAnimate, play } from '@/shared/lib/animate'

/** For a box whose content is replaced in place, as the next step of a picker: it grows or shrinks to its new height. */
export function useSmoothHeight<Node extends HTMLElement>() {
  const ref = useRef<Node>(null)
  const last = useRef<{ box: Node; height: number } | null>(null)
  const moving = useRef<Animation | null>(null)
  useLayoutEffect(() => {
    const box = ref.current
    if (!box) {
      last.current = null
      return
    }
    // Changed again while it moves: it goes on from the height it shows.
    const from =
      moving.current?.playState === 'running'
        ? box.offsetHeight
        : last.current?.height
    moving.current?.cancel()
    moving.current = null
    const isSameBox = last.current?.box === box
    const height = box.offsetHeight
    last.current = { box, height }
    if (isSameBox && from !== undefined && from !== height && canAnimate()) {
      moving.current = play(box, [
        { height: `${from}px`, overflow: 'hidden' },
        { height: `${height}px`, overflow: 'hidden' },
      ])
    }
  })
  return ref
}
