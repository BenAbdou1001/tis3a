import { z } from 'zod';
import { TasksSchema } from '@modules/tasks/dtos/tasks.dto';

/**
 * Shapes the filtered tasks, oldest first (contracts `TaskDto[]`).
 * @public
 */
export const TasksListResponseSchema = z.array(TasksSchema);

/**
 * The filtered tasks of the signed-in user.
 * @public
 */
export type TasksListResponseDto = z.infer<typeof TasksListResponseSchema>;
