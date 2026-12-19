import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { PlanArea, PlanFormValues } from '../types'
import { staleAfterPlanCreate, staleAfterRebalance } from './keys'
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

/** Applies a new 9-point set from today; plan areas left out drop to 0. */
export const useRebalance = (weekStart: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (points: Readonly<Record<string, number>>) =>
      plansService.rebalance(weekStart, {
        points: Object.entries(points).map(([areaId, value]) => ({
          areaId,
          points: value,
        })),
      }),
    onSuccess: () =>
      Promise.all(
        staleAfterRebalance.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  })
}
