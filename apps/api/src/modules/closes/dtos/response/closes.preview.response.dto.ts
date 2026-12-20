import { BLOCKS, CLOSE_CELLS } from '@tis3a/contracts';
import { z } from 'zod';
import { ClosesSchema } from '@modules/closes/dtos/closes.dto';
import { HabitsSchema } from '@modules/habits/dtos/habits.dto';
import { TasksSchema } from '@modules/tasks/dtos/tasks.dto';

/**
 * Shapes a day's close preview on the wire (contracts `ClosePreviewDto`).
 * @public
 */
export const ClosesPreviewResponseSchema = z.object({
    date: z.iso.date(),
    sessionCount: z.number().int(),
    minutes: z.number().int(),
    habits: z.array(HabitsSchema),
    unfinishedTasks: z.array(TasksSchema),
    cells: z.array(z.uuid().nullable()).length(CLOSE_CELLS),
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
