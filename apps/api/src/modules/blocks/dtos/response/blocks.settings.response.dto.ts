import { BLOCKS, BLOCK_TYPES } from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Shapes the ten block types on the wire, in day order (contracts `BlockSettingDto`).
 * @public
 */
export const BlocksSettingsResponseSchema = z.array(
    z.object({
        block: z.enum(BLOCKS),
        type: z.enum(BLOCK_TYPES),
    }),
);

/**
 * The ten block types of the signed-in user.
 * @public
 */
export type BlocksSettingsResponseDto = z.infer<
    typeof BlocksSettingsResponseSchema
>;
