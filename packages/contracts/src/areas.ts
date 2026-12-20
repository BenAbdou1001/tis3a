import type { Swatch } from './shared.js'

/** A sub-category of an area, in list order. */
export interface SubCategoryDto {
  id: string
  name: string
}

/** One active area with its sub-categories. Response of GET /v1/areas/list (by position), create and update. */
export interface AreaDto {
  id: string
  name: string
  swatch: Swatch
  position: number
  subCategories: SubCategoryDto[]
}

/** Body of POST /v1/areas/create. Without `swatch` the area gets the least used one (first unused first). */
export interface AreaCreateRequest {
  name: string
  swatch?: Swatch
}

/**
 * Body of PUT /v1/areas/update/:id; every key is optional. `position` moves the area to that index of the list.
 * `subCategories` is the full list in order: an item without `id` is created, a missing id is deleted.
 */
export interface AreaUpdateRequest {
  name?: string
  swatch?: Swatch
  position?: number
  subCategories?: { id?: string; name: string }[]
}

/**
 * `metadata` of 409 `areas.hasOpenTasks`, answered by POST /v1/areas/archive/:id (204 otherwise) while the area has
 * open tasks. An archived area leaves the area list and plan forms; its sessions stay and count in Insights.
 */
export interface AreaHasOpenTasksMetadata {
  tasks: { id: string; title: string }[]
}
