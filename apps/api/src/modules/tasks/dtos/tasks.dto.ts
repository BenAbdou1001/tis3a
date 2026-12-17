import { TASK_STATES } from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Shapes a task with its derived state on the wire (contracts `TaskDto`).
 * @public
 */
export const TasksSchema = z.object({
    id: z.uuid(),
    title: z.string(),
    notes: z.string().nullable(),
    areaId: z.uuid(),
    subCategoryId: z.uuid().nullable(),
    thisWeek: z.boolean(),
    isGoal: z.boolean(),
    doneAt: z.iso.datetime().nullable(),
    state: z.enum(TASK_STATES),
});

/**
 * Task as it appears on the wire.
 * @public
 */
export type TasksDto = z.infer<typeof TasksSchema>;
