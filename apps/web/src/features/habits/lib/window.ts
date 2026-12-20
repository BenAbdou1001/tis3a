import type { HabitBlock } from '../types'

/**
 * The habit's daily window in a block, as the API places it: in a `before_*` block it ends at the prayer, otherwise it
 * starts with the block; never longer than the block. `null` when the block does not exist today.
 */
export function habitWindow(
  block: HabitBlock,
  minutes: number,
): { start: number; end: number } | null {
  if (block.start === null || block.end === null) {
    return null
  }
  const length = Math.min(minutes, block.end - block.start)
  return block.name.startsWith('before_')
    ? { start: block.end - length, end: block.end }
    : { start: block.start, end: block.start + length }
}
