import { z } from 'zod'

// Messages are catalogue keys (forms-and-tables §1). "The sub-category belongs to the area" holds by construction:
// the select lists only the area's, and changing the area clears it.
export const taskFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'tasks.errors.titleRequired')
    .max(200, 'tasks.errors.titleTooLong'),
  notes: z.string().max(2000, 'tasks.errors.notesTooLong'),
  areaId: z.string().min(1, 'tasks.errors.areaRequired'),
  subCategoryId: z.string().nullable(),
  thisWeek: z.boolean(),
  isGoal: z.boolean(),
  done: z.boolean(),
})
