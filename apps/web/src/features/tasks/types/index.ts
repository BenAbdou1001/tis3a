import type { Swatch } from '@tis3a/contracts'

/** An area as the task form needs it: the select shows its dot, the sub-category select its sub-categories. */
export interface TaskArea {
  id: string
  name: string
  swatch: Swatch
  subCategories: { id: string; name: string }[]
}

export interface Task {
  id: string
  title: string
  /** Empty when the task has none. */
  notes: string
  areaId: string
  subCategoryId: string | null
  thisWeek: boolean
  isGoal: boolean
  done: boolean
}

export interface TaskFormValues {
  title: string
  notes: string
  areaId: string
  subCategoryId: string | null
  thisWeek: boolean
  isGoal: boolean
  done: boolean
}
