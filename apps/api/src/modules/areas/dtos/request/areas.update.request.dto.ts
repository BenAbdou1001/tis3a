import { SWATCHES } from '@tis3a/contracts';
import { z } from 'zod';
import { AreasNameMaxLength } from '@modules/areas/constants/areas.constant';

const name = z.string().trim().min(1).max(AreasNameMaxLength);

/**
 * Validates the body of PUT /v1/areas/update/:id (contracts `AreaUpdateRequest`). `subCategories` is the full list:
 * its names must be unique (case-insensitive) and its ids distinct.
 * @public
 */
export const AreasUpdateRequestSchema = z
    .object({
        name: name.optional(),
        swatch: z.enum(SWATCHES).optional(),
        position: z.int().min(0).optional(),
        subCategories: z
            .array(z.object({ id: z.uuid().optional(), name }).strict())
            .refine(
                items =>
                    new Set(items.map(item => item.name.toLowerCase())).size ===
                    items.length,
                { message: 'Sub-category names must be unique' },
            )
            .refine(
                items => {
                    const ids = items.flatMap(item => item.id ?? []);

                    return new Set(ids).size === ids.length;
                },
                { message: 'Sub-category ids must be distinct' },
            )
            .optional(),
    })
    .strict();

/**
 * Body of PUT /v1/areas/update/:id.
 * @public
 */
export type AreasUpdateRequestDto = z.infer<typeof AreasUpdateRequestSchema>;
