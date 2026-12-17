import { z } from 'zod';
import {
    TasksNotesMaxLength,
    TasksTitleMaxLength,
} from '@modules/tasks/constants/tasks.constant';

/**
 * Validates the body of PUT /v1/tasks/update/:id (contracts `TaskUpdateRequest`). `null` clears `notes` or
 * `subCategoryId`; `done` sets or clears `doneAt`.
 * @public
 */
export const TasksUpdateRequestSchema = z
    .object({
        title: z.string().trim().min(1).max(TasksTitleMaxLength).optional(),
        notes: z.string().trim().max(TasksNotesMaxLength).nullable().optional(),
        areaId: z.uuid().optional(),
        subCategoryId: z.uuid().nullable().optional(),
        thisWeek: z.boolean().optional(),
        isGoal: z.boolean().optional(),
        done: z.boolean().optional(),
    })
    .strict();

/**
 * Body of PUT /v1/tasks/update/:id.
 * @public
 */
export type TasksUpdateRequestDto = z.infer<typeof TasksUpdateRequestSchema>;
