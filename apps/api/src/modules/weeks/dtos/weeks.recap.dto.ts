import { PRAYERS } from '@tis3a/contracts';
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
        }),
    ),
    days: z.array(
        z.object({
            date: z.iso.date(),
            note: z.string().nullable(),
            areas: z.array(
                z.object({ areaId: z.uuid(), minutes: z.number().int() }),
            ),
        }),
    ),
    best: z
        .object({ prayer: z.enum(PRAYERS), minutes: z.number().int() })
        .nullable(),
    habit: z
        .object({
            name: z.string(),
            done: z.number().int(),
            total: z.number().int(),
        })
        .nullable(),
    carryOver: z.array(
        z.object({ areaId: z.uuid(), tasks: z.array(TasksSchema) }),
    ),
});

/**
 * The wrap-up recap as it appears on the wire.
 * @public
 */
export type WeeksRecapDto = z.infer<typeof WeeksRecapSchema>;
