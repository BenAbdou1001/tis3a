import { z } from 'zod';
import { calendarDay } from '@common/prayer/utils/prayer.calculation.util';

/**
 * Validates the route params of POST /v1/reviews/complete/:weekStart.
 * @public
 */
export const ReviewsWeekRequestSchema = z
    .object({
        weekStart: z
            .string()
            .refine(
                value => calendarDay(value) !== null,
                'Not a real YYYY-MM-DD date',
            ),
    })
    .strict();

/**
 * Route params of POST /v1/reviews/complete/:weekStart.
 * @public
 */
export type ReviewsWeekRequestDto = z.infer<typeof ReviewsWeekRequestSchema>;
