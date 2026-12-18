import type { Swatch } from '@tis3a/contracts'

export interface SubCategory {
  id: string
  name: string
}

export interface Area {
  id: string
  name: string
  swatch: Swatch
  subCategories: SubCategory[]
}

/** A sub-category row of the editor. `key` is stable across renames and moves; `id` is absent until saved. */
export interface SubCategoryDraft {
  key: string
  id?: string
  name: string
}

export interface AreaFormValues {
  name: string
  swatch: Swatch
  subCategories: SubCategoryDraft[]
}
