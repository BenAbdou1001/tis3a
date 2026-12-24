import { useRef } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { AreaDto } from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import { toast } from '@/shared/stores/toast-store'
import type { AreaFormValues } from '../types'
import { areasKeys, staleAfterAreaSave } from './keys'
import { moveTo, toArea, toUpdateRequest } from './mappers'
import { areasService } from './service'

/**
 * Creates the area (`id` absent) or updates it. Create takes only a name and a swatch, so a new area's sub-categories
 * follow in a second call; when that call fails, a retry updates the area already created instead of creating it again.
 */
export const useSaveArea = (id?: string) => {
  const queryClient = useQueryClient()
  const createdId = useRef<string | undefined>(undefined)
  return useMutation({
    mutationFn: async (values: AreaFormValues) => {
      const body = toUpdateRequest(values)
      const existing = id ?? createdId.current
      if (existing) {
        return toArea(await areasService.update(existing, body))
      }
      const created = await areasService.create({
        name: body.name,
        swatch: body.swatch,
      })
      if (body.subCategories.length === 0) {
        return toArea(created)
      }
      createdId.current = created.id
      return toArea(
        await areasService.update(created.id, {
          subCategories: body.subCategories,
        }),
      )
    },
    // Settled, not success: a half-done create still changed the list.
    onSettled: () =>
      Promise.all(
        staleAfterAreaSave.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  })
}

/** Archives the area (409 `areas.hasOpenTasks` while it has open tasks); it leaves the lists, its sessions stay. */
export const useArchiveArea = (id: string, onArchived: () => void) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => areasService.archive(id),
    // Close first: refreshed lists without the area would turn the open editor into "not found".
    onSuccess: () => {
      onArchived()
      return Promise.all(
        staleAfterAreaSave.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      )
    },
  })
}

/** Moves an area to another place in the list. The list moves first; a failure puts it back. */
export const useMoveArea = () => {
  const queryClient = useQueryClient()
  const mutationKey = [...areasKeys.all, 'move']
  return useMutation({
    mutationKey,
    // One after the other: each position counts on the move before it.
    scope: { id: 'areas-move' },
    mutationFn: ({ id, position }: { id: string; position: number }) =>
      areasService.update(id, { position }),
    onMutate: async ({ id, position }) => {
      await queryClient.cancelQueries({ queryKey: areasKeys.list() })
      const previous = queryClient.getQueryData<AreaDto[]>(areasKeys.list())
      if (previous) {
        queryClient.setQueryData(
          areasKeys.list(),
          moveTo(previous, id, position),
        )
      }
      return { previous }
    },
    onError: (_error, _move, context) => {
      queryClient.setQueryData(areasKeys.list(), context?.previous)
      toast(t('common.failed'))
    },
    // Only after the last move, so an older order never shows between two.
    onSettled: () =>
      queryClient.isMutating({ mutationKey }) === 1
        ? Promise.all(
            staleAfterAreaSave.map((queryKey) =>
              queryClient.invalidateQueries({ queryKey }),
            ),
          )
        : undefined,
  })
}
