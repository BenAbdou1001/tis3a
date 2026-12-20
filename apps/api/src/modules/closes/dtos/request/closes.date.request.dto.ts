import { z } from 'zod';
import { calendarDay } from '@common/prayer/utils/prayer.calculation.util';

/**
 * Validates the route params of GET /v1/closes/preview/:date.
 * @public
 */
export const ClosesDateRequestSchema = z
    .object({
        date: z
            .string()
            .refine(
                value => calendarDay(value) !== null,
                'Not a real YYYY-MM-DD date',
            ),
    })
    .strict();

/**
 * Route params of GET /v1/closes/preview/:date.
 * @public
 */
export type ClosesDateRequestDto = z.infer<typeof ClosesDateRequestSchema>;
