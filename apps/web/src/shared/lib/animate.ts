// The curve and the time of motion.css (`--ease-out`, `--motion-move`).
const EASE_OUT = 'cubic-bezier(0.32, 0.72, 0, 1)'
const MOVE_MS = 340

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
