import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { PlanArea, PlanFormValues } from '../types'
import { staleAfterPlanCreate } from './keys'
import { toCreateRequest, toPlan } from './mappers'
import { plansService } from './service'

/** One request creates the plan with its new areas and goal tasks. */
export const useCreatePlan = (
  weekStart: string,
  areas: readonly PlanArea[],
) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (values: PlanFormValues) =>
      toPlan(
        await plansService.create(toCreateRequest(weekStart, areas, values)),
      ),
    onSuccess: () =>
      Promise.all(
        staleAfterPlanCreate.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  })
}
