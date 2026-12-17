import { SWATCHES } from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Shapes an area with its sub-categories on the wire (contracts `AreaDto`).
 * @public
 */
export const AreasSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    swatch: z.enum(SWATCHES),
    position: z.int(),
    subCategories: z.array(z.object({ id: z.uuid(), name: z.string() })),
});

/**
 * Area as it appears on the wire.
 * @public
 */
export type AreasDto = z.infer<typeof AreasSchema>;
