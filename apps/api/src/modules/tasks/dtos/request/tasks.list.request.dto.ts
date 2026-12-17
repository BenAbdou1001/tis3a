import { z } from 'zod';

/**
 * Validates the query of GET /v1/tasks/list (contracts `TaskListQuery`).
 * @public
 */
export const TasksListRequestSchema = z
    .object({
        areaId: z.uuid().optional(),
        thisWeek: z.stringbool().optional(),
        open: z.stringbool().optional(),
    })
    .strict();

/**
 * Query of GET /v1/tasks/list.
 * @public
 */
export type TasksListRequestDto = z.infer<typeof TasksListRequestSchema>;
