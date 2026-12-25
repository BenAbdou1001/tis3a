import { BLOCKS, SCHEDULE_MODES } from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Shapes a week's schedule on the wire (contracts `ScheduleDto`).
 * @public
 */
export const PlansScheduleSchema = z.object({
    weekStart: z.iso.date(),
    scheduleMode: z.enum(SCHEDULE_MODES),
    days: z.array(
        z.object({
            date: z.iso.date(),
            blocks: z.array(
                z.object({
                    name: z.enum(BLOCKS),
                    start: z.string(),
                    end: z.string(),
                    areaId: z.uuid().nullable(),
                    plannedMinutes: z.number().int().nullable(),
                }),
            ),
        }),
    ),
    minutesLeft: z
        .array(z.object({ areaId: z.uuid(), minutes: z.number().int() }))
        .nullable(),
});

/**
 * Week schedule as it appears on the wire.
 * @public
 */
export type PlansScheduleDto = z.infer<typeof PlansScheduleSchema>;
