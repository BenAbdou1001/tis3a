import { useRef } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { AreaFormValues } from '../types'
import { staleAfterAreaSave } from './keys'
import { toArea, toUpdateRequest } from './mappers'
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
