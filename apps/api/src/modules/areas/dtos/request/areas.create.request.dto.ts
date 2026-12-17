import { SWATCHES } from '@tis3a/contracts';
import { z } from 'zod';
import { AreasNameMaxLength } from '@modules/areas/constants/areas.constant';

/**
 * Validates the body of POST /v1/areas/create (contracts `AreaCreateRequest`).
 * @public
 */
export const AreasCreateRequestSchema = z
    .object({
        name: z.string().trim().min(1).max(AreasNameMaxLength),
        swatch: z.enum(SWATCHES).optional(),
    })
    .strict();

/**
 * Body of POST /v1/areas/create.
 * @public
 */
export type AreasCreateRequestDto = z.infer<typeof AreasCreateRequestSchema>;
