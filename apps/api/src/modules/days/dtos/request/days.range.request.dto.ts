import { z } from 'zod';
import { DaysDateSchema } from '@modules/days/dtos/request/days.get.request.dto';

/**
 * Validates the query of GET /v1/days/range. The 42-day limit is a product rule the domain enforces (`rangeTooLong`).
 * @public
 */
export const DaysRangeRequestSchema = z
    .object({ from: DaysDateSchema, to: DaysDateSchema })
    .strict()
    .refine(({ from, to }) => from <= to, {
        path: ['to'],
        message: '`to` must not be before `from`',
    });

/**
 * Query of GET /v1/days/range.
 * @public
 */
export type DaysRangeRequestDto = z.infer<typeof DaysRangeRequestSchema>;
