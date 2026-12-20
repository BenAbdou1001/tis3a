import type { Verdict } from '@tis3a/contracts'

/** The verdict disagrees with the goal tasks: achieved with one still open, or not achieved with all done. */
export function isMismatch(
  verdict: Verdict | null,
  goal: { done: number; total: number },
): boolean {
  if (goal.total === 0) {
    return false
  }
  return (
    (verdict === 'achieved' && goal.done < goal.total) ||
    (verdict === 'not' && goal.done === goal.total)
  )
}
