import { z } from 'zod';
import {
    TasksNotesMaxLength,
    TasksTitleMaxLength,
} from '@modules/tasks/constants/tasks.constant';

/**
 * Validates the body of POST /v1/tasks/create (contracts `TaskCreateRequest`).
 * @public
 */
export const TasksCreateRequestSchema = z
    .object({
        title: z.string().trim().min(1).max(TasksTitleMaxLength),
        notes: z.string().trim().max(TasksNotesMaxLength).optional(),
        areaId: z.uuid(),
        subCategoryId: z.uuid().optional(),
        thisWeek: z.boolean().optional(),
        isGoal: z.boolean().optional(),
    })
    .strict();

/**
 * Body of POST /v1/tasks/create.
 * @public
 */
export type TasksCreateRequestDto = z.infer<typeof TasksCreateRequestSchema>;
