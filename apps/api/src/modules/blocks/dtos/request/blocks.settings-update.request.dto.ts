import { BLOCKS, BLOCK_TYPES } from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Validates the body of PUT /v1/blocks/settings (contracts `BlockSettingsUpdateRequest`). Names and types are checked
 * here; that all ten are present once is a product rule the domain enforces (`invalidLayout`).
 * @public
 */
export const BlocksSettingsUpdateRequestSchema = z
    .object({
        blocks: z.array(
            z
                .object({
                    block: z.enum(BLOCKS),
                    type: z.enum(BLOCK_TYPES),
                })
                .strict(),
        ),
    })
    .strict();

/**
 * Body of PUT /v1/blocks/settings.
 * @public
 */
export type BlocksSettingsUpdateRequestDto = z.infer<
    typeof BlocksSettingsUpdateRequestSchema
>;
