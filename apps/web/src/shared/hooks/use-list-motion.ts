import { useLayoutEffect, useRef } from 'react'
import { canAnimate, play, shiftOf } from '@/shared/lib/animate'

/** Long enough to see the tick before the row goes. */
const LEAVE_MS = 340

/** For a list whose rows come, go and move: a new row fades in, a removed one fades out, the others slide to their place. */
export function useListMotion<Node extends HTMLElement>() {
  const ref = useRef<Node>(null)
  const before = useRef<Map<HTMLElement, { x: number; y: number }> | null>(null)
  useLayoutEffect(() => {
    const list = ref.current
    if (!list) {
      before.current = null
      return
    }
    const previous = before.current
    const rows = Array.from(list.children).filter(
      (row): row is HTMLElement =>
        row instanceof HTMLElement && !row.hasAttribute('data-leaving'),
    )
    // Offsets, not rectangles: a row still moving is measured where it will stand.
    before.current = new Map(
      rows.map((row) => [row, { x: row.offsetLeft, y: row.offsetTop }]),
    )
    if (previous && rows[0] && !previous.has(rows[0])) {
      // A scrolled list would hide a new first row.
      list.scrollTop = 0
    }
    if (!previous || !canAnimate()) {
      return
    }
    const gone = [...previous].filter(([row]) => !rows.includes(row))
    const delay = gone.length > 0 ? LEAVE_MS / 2 : 0
    for (const row of rows) {
      const from = previous.get(row)
      if (!from) {
        // A note that the list is empty rises into the space the last row left.
        const drop = row.hasAttribute('data-empty') ? 10 : -10
        play(
          row,
          [{ opacity: 0, transform: `translateY(${drop}px)` }, {}],
          delay,
        )
        continue
      }
      const x = from.x - row.offsetLeft
      const y = from.y - row.offsetTop
      if (x || y) {
        // Still moving, or let go of by a drag: it goes on from where it shows, with no jump back.
        const held = shiftOf(row)
        row.getAnimations?.().forEach((animation) => animation.cancel())
        row.style.transform = ''
        play(
          row,
          [{ transform: `translate(${x + held.x}px, ${y + held.y}px)` }, {}],
          delay,
        )
      }
    }
    for (const [row, { x, y }] of gone) {
      leave(list, row, x, y)
    }
  })
  return ref
}

/** React has let go of the row: it goes back in for its last moment, out of the flow and out of reach. */
function leave(list: HTMLElement, row: HTMLElement, x: number, y: number) {
  row.setAttribute('data-leaving', '')
  row.setAttribute('aria-hidden', 'true')
  row.inert = true
  list.append(row)
  const width = `${list.clientWidth}px`
  Object.assign(row.style, {
    position: 'absolute',
    left: `${x}px`,
    top: `${y}px`,
    maxWidth: width,
    minWidth: getComputedStyle(list).display === 'grid' ? '0' : width,
  })
  void play(row, [{}, { opacity: 1, offset: 0.5 }, { opacity: 0 }], 0, LEAVE_MS)
    .finished.catch(() => undefined)
    .then(() => row.remove())
}
