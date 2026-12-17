import { z } from 'zod';
import { calendarDay } from '@common/prayer/utils/prayer.calculation.util';

/**
 * Validates the route params of GET /v1/plans/get/:weekStart.
 * @public
 */
export const PlansWeekRequestSchema = z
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
 * Route params of GET /v1/plans/get/:weekStart.
 * @public
 */
export type PlansWeekRequestDto = z.infer<typeof PlansWeekRequestSchema>;
