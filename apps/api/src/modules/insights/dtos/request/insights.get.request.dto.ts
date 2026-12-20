import { z } from 'zod';
import { DaysDateSchema } from '@modules/days/dtos/request/days.get.request.dto';

/**
 * Validates the query of GET /v1/insights/get. The 366-day limit is a product rule the domain enforces (`rangeTooLong`).
 * @public
 */
export const InsightsGetRequestSchema = z
    .object({ from: DaysDateSchema, to: DaysDateSchema })
    .strict()
    .refine(({ from, to }) => from <= to, {
        path: ['to'],
        message: '`to` must not be before `from`',
    });

/**
 * Query of GET /v1/insights/get.
 * @public
 */
export type InsightsGetRequestDto = z.infer<typeof InsightsGetRequestSchema>;
