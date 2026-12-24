import { SWATCHES } from '@tis3a/contracts'
import type { AreaDto, AreaUpdateRequest, Swatch } from '@tis3a/contracts'
import type { Area, AreaFormValues } from '../types'

export const toArea = (dto: AreaDto): Area => ({
  id: dto.id,
  name: dto.name,
  swatch: dto.swatch,
  subCategories: dto.subCategories.map(({ id, name }) => ({ id, name })),
})

/** Domain rule: a new area gets the first swatch no area uses; with all eight used, the least used (first wins a tie). */
export const firstUnusedSwatch = (areas: readonly Area[]): Swatch => {
  const uses = (swatch: Swatch) =>
    areas.filter((area) => area.swatch === swatch).length
  return SWATCHES.reduce((best, swatch) =>
    uses(swatch) < uses(best) ? swatch : best,
  )
}

export const toFormValues = (
  area: Area | undefined,
  areas: readonly Area[],
): AreaFormValues => ({
  name: area?.name ?? '',
  swatch: area?.swatch ?? firstUnusedSwatch(areas),
  subCategories: (area?.subCategories ?? []).map(({ id, name }) => ({
    key: id,
    id,
    name,
  })),
})

/** The full update body: the sub-categories in order, an item without `id` is created, a missing id is deleted. */
export const toUpdateRequest = (
  values: AreaFormValues,
): Required<Omit<AreaUpdateRequest, 'position'>> => ({
  name: values.name.trim(),
  swatch: values.swatch,
  subCategories: values.subCategories.map(({ id, name }) =>
    id ? { id, name: name.trim() } : { name: name.trim() },
  ),
})

/** The list with the area `id` at `position`. */
export const moveTo = (
  areas: readonly AreaDto[],
  id: string,
  position: number,
): AreaDto[] => {
  const rest = areas.filter((area) => area.id !== id)
  const moved = areas.filter((area) => area.id === id)
  return [...rest.slice(0, position), ...moved, ...rest.slice(position)]
}
