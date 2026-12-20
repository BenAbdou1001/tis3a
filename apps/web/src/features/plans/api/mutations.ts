import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { PlanCreateRequest, PlanDto } from '@tis3a/contracts'
import type { PlanArea, PlanFormValues } from '../types'
import { staleAfterPlanCreate, staleAfterRebalance } from './keys'
import { toCreateRequest, toPlan } from './mappers'
import { plansService } from './service'

/**
 * One request creates the plan with its new areas and goal tasks. `send` replaces that request (the wrap-up sends the
 * body inside its review); it answers with the created plan.
 */
export const useCreatePlan = (
  weekStart: string,
  areas: readonly PlanArea[],
  send: (body: PlanCreateRequest) => Promise<PlanDto> = plansService.create,
) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (values: PlanFormValues) =>
      toPlan(await send(toCreateRequest(weekStart, areas, values))),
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
