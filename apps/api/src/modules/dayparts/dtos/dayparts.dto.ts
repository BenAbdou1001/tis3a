import { BLOCKS } from '@tis3a/contracts';
import { z } from 'zod';
import { DaypartsMaxMinutes } from '@modules/dayparts/constants/dayparts.constant';
import { DaysResponseSchema } from '@modules/days/dtos/response/days.response.dto';

/**
 * Shapes one part of a divided block, sent and answered: an area, or rest (`areaId: null`).
 * @public
 */
export const DaypartsPartSchema = z
    .object({
        areaId: z.uuid().nullable(),
        minutes: z.number().int().positive().max(DaypartsMaxMinutes),
    })
    .strict();

/**
 * Part of a divided block as it appears on the wire.
 * @public
 */
export type DaypartsPartDto = z.infer<typeof DaypartsPartSchema>;

/**
 * Shapes the division of a block on the wire (contracts `DayDivisionDto`).
 * @public
 */
export const DaypartsDivisionSchema = z.object({
    start: z.string().regex(/^\d{2}:\d{2}$/),
    parts: z.array(DaypartsPartSchema),
});

/**
 * Division of a block as it appears on the wire.
 * @public
 */
export type DaypartsDivisionDto = z.infer<typeof DaypartsDivisionSchema>;

/**
 * Shapes a block of a day with the plan's area and the user's division on the wire (contracts `TodayBlockDto`).
 * @public
 */
export const DaypartsBlockSchema =
    DaysResponseSchema.shape.blocks.element.extend({
        areaId: z.uuid().nullable(),
        plannedMinutes: z.number().int().nullable(),
        division: DaypartsDivisionSchema.nullable(),
    });

/**
 * Block of a day with its area and division as it appears on the wire.
 * @public
 */
export type DaypartsBlockDto = z.infer<typeof DaypartsBlockSchema>;

/**
 * Shapes a divided block on the wire (contracts `DaypartsDto`).
 * @public
 */
export const DaypartsSchema = DaypartsDivisionSchema.extend({
    block: z.enum(BLOCKS),
});

/**
 * Divided block as it appears on the wire.
 * @public
 */
export type DaypartsDto = z.infer<typeof DaypartsSchema>;
