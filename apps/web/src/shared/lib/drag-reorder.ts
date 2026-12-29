import type { PointerEvent as ReactPointerEvent } from 'react'
import { canAnimate, play } from './animate'

/** Where the dragged row lands: after every row whose middle it has passed. */
export function targetIndex(
  middles: readonly number[],
  from: number,
  moved: number,
): number {
  const at = (middles[from] ?? 0) + moved
  return middles.filter((middle, index) => index !== from && middle < at).length
}

/**
 * The `onPointerDown` of a row's grip, inside an `li` of the list. The row follows the pointer and the others open the
 * space it will take; on release `onMove` reorders, and the list's motion settles the rows from where they show.
 * Keyboard users have the list's own up and down buttons.
 */
export function dragReorder(
  event: ReactPointerEvent<HTMLElement>,
  onMove: (from: number, to: number) => void,
) {
  const grip = event.currentTarget
  const row = grip.closest('li')
  // A second finger starts no second drag.
  if (!event.isPrimary || event.button !== 0 || !row?.parentElement) {
    return
  }
  event.preventDefault()
  const rows = Array.from(row.parentElement.children).filter(
    (item): item is HTMLElement =>
      item instanceof HTMLElement && !item.hasAttribute('data-leaving'),
  )
  const from = rows.indexOf(row)
  const middles = rows.map((item) => item.offsetTop + item.offsetHeight / 2)
  const next = rows[from + 1] ?? rows[from - 1]
  // The height of the row and of the gap under it.
  const step = next
    ? Math.abs(next.offsetTop - row.offsetTop)
    : row.offsetHeight
  const startY = event.clientY
  let to = from
  grip.setPointerCapture(event.pointerId)
  row.setAttribute('data-dragging', '')
  for (const item of rows) {
    if (item !== row && canAnimate()) {
      item.style.transition = 'transform var(--motion-move) var(--ease-out)'
    }
  }

  const follow = (move: PointerEvent) => {
    const moved = move.clientY - startY
    to = targetIndex(middles, from, moved)
    row.style.transform = `translateY(${moved}px)`
    rows.forEach((item, index) => {
      if (item === row) {
        return
      }
      const shift =
        index > from && index <= to
          ? -step
          : index < from && index >= to
            ? step
            : 0
      item.style.transform = shift ? `translateY(${shift}px)` : ''
    })
  }
  const release = (end: PointerEvent) => {
    grip.removeEventListener('pointermove', follow)
    grip.removeEventListener('pointerup', release)
    grip.removeEventListener('pointercancel', release)
    row.removeAttribute('data-dragging')
    for (const item of rows) {
      item.style.transition = ''
    }
    if (to !== from && end.type === 'pointerup') {
      onMove(from, to)
      return
    }
    // Nothing moves: every row goes home from where it is.
    for (const item of rows) {
      const { transform } = item.style
      item.style.transform = ''
      if (transform && canAnimate()) {
        play(item, [{ transform }, {}])
      }
    }
  }
  grip.addEventListener('pointermove', follow)
  grip.addEventListener('pointerup', release)
  grip.addEventListener('pointercancel', release)
}
