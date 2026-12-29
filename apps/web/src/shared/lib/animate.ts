// The curve and the times of motion.css (`--ease-out`, `--motion-*`), for what is animated from script.
export const EASE_OUT = 'cubic-bezier(0.32, 0.72, 0, 1)'
export const MOVE_MS = 340
export const LARGE_MS = 460

/** Off for a visitor who asked for less motion, and where there is nothing to animate with (tests). */
export const canAnimate = () =>
  typeof Element.prototype.animate === 'function' &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Moves an element from the given frames to where it stands. */
export const play = (
  node: Element,
  frames: Keyframe[],
  delay = 0,
  duration = MOVE_MS,
) =>
  node.animate(frames, { duration, delay, easing: EASE_OUT, fill: 'backwards' })

/** How far a transform holds the element from its place, mid-animation or mid-drag. */
export function shiftOf(node: Element): { x: number; y: number } {
  const { transform } = getComputedStyle(node)
  if (!transform || transform === 'none') {
    return { x: 0, y: 0 }
  }
  const { m41, m42 } = new DOMMatrix(transform)
  return { x: m41, y: m42 }
}
