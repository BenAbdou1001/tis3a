import { BLOCKS, HABIT_MINUTES, SWATCHES } from '@tis3a/contracts'
import { z } from 'zod'

// Messages are catalogue keys (forms-and-tables §1).
export const habitFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'habits.editor.errors.nameRequired')
    .max(40, 'habits.editor.errors.nameTooLong'),
  swatch: z.enum(SWATCHES),
  block: z.enum(BLOCKS),
  minutes: z.union(HABIT_MINUTES.map((m) => z.literal(m))),
})
