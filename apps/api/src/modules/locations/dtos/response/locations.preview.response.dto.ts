import { CALC_METHODS } from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Shapes today's prayer times at a candidate location (contracts `LocationPreviewDto`).
 * @public
 */
export const LocationsPreviewResponseSchema = z.object({
    method: z.enum(CALC_METHODS),
    methodLabel: z.string(),
    times: z.object({
        fajr: z.string(),
        dhuhr: z.string(),
        asr: z.string(),
        maghrib: z.string(),
        isha: z.string(),
    }),
});

/**
 * Today's prayer times at a candidate location.
 * @public
 */
export type LocationsPreviewResponseDto = z.infer<
    typeof LocationsPreviewResponseSchema
>;
