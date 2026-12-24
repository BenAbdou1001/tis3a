import { z } from 'zod';

/**
 * Validates the body of POST /v1/notes/to-task/:id (contracts `NoteToTaskRequest`).
 * @public
 */
export const NotesToTaskRequestSchema = z
    .object({ areaId: z.uuid().optional() })
    .strict();

/**
 * Body of POST /v1/notes/to-task/:id.
 * @public
 */
export type NotesToTaskRequestDto = z.infer<typeof NotesToTaskRequestSchema>;
