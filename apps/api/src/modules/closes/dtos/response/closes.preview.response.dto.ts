import { BLOCKS } from '@tis3a/contracts';
import { z } from 'zod';
import { ClosesSchema } from '@modules/closes/dtos/closes.dto';
import { DaysResponseSchema } from '@modules/days/dtos/response/days.response.dto';
import { HabitsSchema } from '@modules/habits/dtos/habits.dto';
import { TasksSchema } from '@modules/tasks/dtos/tasks.dto';

/**
 * Shapes a day's close preview on the wire (contracts `ClosePreviewDto`).
 * @public
 */
export const ClosesPreviewResponseSchema = z.object({
    date: z.iso.date(),
    prayers: DaysResponseSchema.shape.prayers,
    sessions: z.array(
        z.object({
            areaId: z.uuid(),
            startMinute: z.number().int(),
            minutes: z.number().int(),
        }),
    ),
    sessionCount: z.number().int(),
    minutes: z.number().int(),
    habits: z.array(HabitsSchema),
    unfinishedTasks: z.array(TasksSchema),
    tomorrow: z
        .object({
            block: z.enum(BLOCKS),
            startMinute: z.number().int(),
            areaId: z.uuid().nullable(),
            task: TasksSchema.nullable(),
        })
        .nullable(),
    streak: z
        .object({
            habitId: z.uuid(),
            habitName: z.string(),
            days: z.number().int(),
        })
        .nullable(),
    close: ClosesSchema.nullable(),
});

/**
 * A day's close preview as it appears on the wire.
 * @public
 */
export type ClosesPreviewResponseDto = z.infer<
    typeof ClosesPreviewResponseSchema
>;
