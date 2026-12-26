import { useMutation, useQueryClient } from '@tanstack/react-query'
import type {
  BlockSettingDto,
  MeDto,
  PlanCreateRequest,
  PlanDto,
  Weekday,
} from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import { toast } from '@/shared/stores/toast-store'
import type { PlanArea, PlanFormValues } from '../types'
import {
  plansKeys,
  staleAfterBlocks,
  staleAfterPlanCreate,
  staleAfterRebalance,
  staleAfterWeekStart,
} from './keys'
import { toCreateRequest, toPlan } from './mappers'
import { prefetchPlanForm } from './queries'
import { plansService } from './service'

/**
 * One request creates the plan with its new areas and goal tasks. `send` replaces that request (the wrap-up sends the
 * body inside its review); it answers with the created plan. The tasks of `leftOut` then leave the week: one that
 * fails stays in it, and the plan is saved either way.
 */
export const useCreatePlan = (
  weekStart: string,
  areas: readonly PlanArea[],
  send: (body: PlanCreateRequest) => Promise<PlanDto> = plansService.create,
) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      values,
      leftOut,
    }: {
      values: PlanFormValues
      leftOut: readonly string[]
    }) => {
      const plan = toPlan(await send(toCreateRequest(weekStart, areas, values)))
      const left = await Promise.allSettled(
        leftOut.map((id) =>
          plansService.updateTask(id, { thisWeek: false, isGoal: false }),
        ),
      )
      return {
        plan,
        allLeft: left.every(({ status }) => status === 'fulfilled'),
      }
    },
    onSuccess: () =>
      Promise.all(
        staleAfterPlanCreate.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  })
}

/** Focus or rest for all ten blocks. The calendar moves first; a failure puts it back. */
export const useSaveBlocks = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (blocks: BlockSettingDto[]) =>
      plansService.saveBlocks({ blocks }),
    onMutate: async (blocks) => {
      await queryClient.cancelQueries({ queryKey: plansKeys.blocks })
      const previous = queryClient.getQueryData<BlockSettingDto[]>(
        plansKeys.blocks,
      )
      queryClient.setQueryData(plansKeys.blocks, blocks)
      return { previous }
    },
    onError: (_error, _blocks, context) => {
      queryClient.setQueryData(plansKeys.blocks, context?.previous)
      toast(t('common.failed'))
    },
    onSuccess: () => {
      for (const queryKey of staleAfterBlocks) {
        void queryClient.invalidateQueries({ queryKey })
      }
    },
  })
}

/** The day weeks start on. What the form of `weekStart` then reads is loaded first, so the form never leaves the page. */
export const useSaveWeekStart = (weekStart: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (weekStartDow: Weekday) => {
      const { refetch: _refetch, ...me } = await plansService.saveSettings({
        weekStartDow,
      })
      await prefetchPlanForm(queryClient, weekStart, me)
      return me
    },
    onSuccess: (me) => {
      queryClient.setQueryData(plansKeys.me, me)
      for (const queryKey of staleAfterWeekStart) {
        void queryClient.invalidateQueries({ queryKey })
      }
    },
    onError: () => toast(t('common.failed')),
  })
}

/** The hours of a week, in minutes. The form moves first; a failure puts it back. */
export const useSaveTarget = () => {
  const queryClient = useQueryClient()
  const set = (weeklyTargetMinutes: number) =>
    queryClient.setQueryData<MeDto>(
      plansKeys.me,
      (me) =>
        me && { ...me, settings: { ...me.settings, weeklyTargetMinutes } },
    )
  return useMutation({
    mutationFn: (weeklyTargetMinutes: number) =>
      plansService.saveSettings({ weeklyTargetMinutes }),
    onMutate: (minutes) => {
      const before = queryClient.getQueryData<MeDto>(plansKeys.me)?.settings
        .weeklyTargetMinutes
      set(minutes)
      return { before }
    },
    onError: (_error, _minutes, context) => {
      if (context?.before) {
        set(context.before)
      }
      toast(t('common.failed'))
    },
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
