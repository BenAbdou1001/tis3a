import { SWATCHES } from '@tis3a/contracts'
import { z } from 'zod'

const NAME_MAX = 40

// Messages are catalogue keys (forms-and-tables §1). Uniqueness of the name is the server's.
export const areaFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'areas.errors.nameRequired')
    .max(NAME_MAX, 'areas.errors.nameTooLong'),
  swatch: z.enum(SWATCHES),
  subCategories: z.array(
    z.object({
      key: z.string(),
      id: z.string().optional(),
      name: z
        .string()
        .trim()
        .min(1, 'areas.errors.subNameRequired')
        .max(NAME_MAX, 'areas.errors.subNameTooLong'),
    }),
  ),
})
