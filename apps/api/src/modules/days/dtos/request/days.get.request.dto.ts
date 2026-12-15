import { z } from 'zod';
import { calendarDay } from '@common/prayer/utils/prayer.calculation.util';

/**
 * A real calendar date `YYYY-MM-DD`.
 * @public
 */
export const DaysDateSchema = z
    .string()
    .refine(value => calendarDay(value) !== null, 'Not a real YYYY-MM-DD date');

/**
 * A real calendar date `YYYY-MM-DD`.
 * @public
 */
export type DaysDateDto = z.infer<typeof DaysDateSchema>;

/**
 * Validates the route params of GET /v1/days/get/:date.
 * @public
 */
export const DaysGetRequestSchema = z.object({ date: DaysDateSchema }).strict();

/**
 * Route params of GET /v1/days/get/:date.
 * @public
 */
export type DaysGetRequestDto = z.infer<typeof DaysGetRequestSchema>;
