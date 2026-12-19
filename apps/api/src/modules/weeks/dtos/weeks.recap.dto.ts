import { z } from 'zod';
import { TasksSchema } from '@modules/tasks/dtos/tasks.dto';

/**
 * Shapes the wrap-up recap on the wire (contracts `WeekRecapDto`).
 * @public
 */
export const WeeksRecapSchema = z.object({
    weekStart: z.iso.date(),
    goal: z.object({
        goalText: z.string(),
        doneCount: z.number().int(),
        totalCount: z.number().int(),
    }),
    areas: z.array(
        z.object({
            areaId: z.uuid(),
            points: z.number().int(),
            plannedMinutes: z.number().int(),
            loggedMinutes: z.number().int(),
            plannedPct: z.number().int(),
            actualPct: z.number().int(),
            gap: z.number().int(),
        }),
    ),
    carryOver: z.array(
        z.object({ areaId: z.uuid(), tasks: z.array(TasksSchema) }),
    ),
});

/**
 * The wrap-up recap as it appears on the wire.
 * @public
 */
export type WeeksRecapDto = z.infer<typeof WeeksRecapSchema>;
