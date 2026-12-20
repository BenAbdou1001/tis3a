import { useQueryClient } from '@tanstack/react-query'
import type { PlanDto, ReviewCompleteRequest } from '@tis3a/contracts'
import { ApiError } from '@/shared/types'
import { wrapupKeys } from './keys'
import { wrapupService } from './service'

/** A carry-over id that is no longer an open task of the week: the step is out of date. */
export const isCarryError = (error: unknown): boolean =>
  error instanceof ApiError &&
  error.module === 'reviews' &&
  error.statusCodeKey === 'carryInvalid'

/**
 * Completes the week with next week's plan. The plan form runs it as its own mutation (pending, plan errors and the
 * stale-key list of a plan create, which covers the review's), so it answers with the new plan. A carry-over error
 * refetches the recap before it is rethrown.
 */
export function useSendReview(weekStart: string) {
  const queryClient = useQueryClient()
  return async (body: ReviewCompleteRequest): Promise<PlanDto> => {
    try {
      return (await wrapupService.complete(weekStart, body)).nextPlan
    } catch (error) {
      if (isCarryError(error)) {
        await queryClient.invalidateQueries({
          queryKey: wrapupKeys.recap(weekStart),
        })
      }
      throw error
    }
  }
}
