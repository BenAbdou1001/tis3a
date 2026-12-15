import { BLOCKS, BLOCK_TYPES, PRAYERS } from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Shapes a day on the wire (contracts `DayDto`).
 * @public
 */
export const DaysResponseSchema = z.object({
    date: z.string(),
    timezone: z.string(),
    prayers: z.array(
        z.object({
            name: z.enum(PRAYERS),
            time: z.string(),
            at: z.string(),
        }),
    ),
    blocks: z.array(
        z.object({
            name: z.enum(BLOCKS),
            start: z.string(),
            end: z.string(),
            durationMinutes: z.number().int(),
            type: z.enum(BLOCK_TYPES),
            exists: z.boolean(),
        }),
    ),
    adjusted: z.boolean(),
});

/**
 * A day of the signed-in user.
 * @public
 */
export type DaysResponseDto = z.infer<typeof DaysResponseSchema>;
