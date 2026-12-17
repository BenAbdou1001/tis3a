import { z } from 'zod';

/**
 * Validates the route params that address one task.
 * @public
 */
export const TasksIdRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route params that address one task.
 * @public
 */
export type TasksIdRequestDto = z.infer<typeof TasksIdRequestSchema>;
