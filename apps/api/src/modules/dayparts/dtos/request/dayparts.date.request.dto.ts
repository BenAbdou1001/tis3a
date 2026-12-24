import { z } from 'zod';

/**
 * Validates the query of DELETE /v1/dayparts/delete/:block: the day, today when left out.
 * @public
 */
export const DaypartsDateRequestSchema = z.object({
    date: z.iso.date().optional(),
});

/**
 * Query of DELETE /v1/dayparts/delete/:block.
 * @public
 */
export type DaypartsDateRequestDto = z.infer<typeof DaypartsDateRequestSchema>;
