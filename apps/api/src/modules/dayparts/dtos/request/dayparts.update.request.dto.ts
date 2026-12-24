import { z } from 'zod';
import { DaypartsMax } from '@modules/dayparts/constants/dayparts.constant';
import { DaypartsPartSchema } from '@modules/dayparts/dtos/dayparts.dto';

/**
 * Validates the body of PUT /v1/dayparts/update/:block (contracts `DaypartsUpdateRequest`).
 * @public
 */
export const DaypartsUpdateRequestSchema = z
    .object({
        date: z.iso.date().optional(),
        parts: z.array(DaypartsPartSchema).max(DaypartsMax),
    })
    .strict();

/**
 * Body of PUT /v1/dayparts/update/:block.
 * @public
 */
export type DaypartsUpdateRequestDto = z.infer<
    typeof DaypartsUpdateRequestSchema
>;
