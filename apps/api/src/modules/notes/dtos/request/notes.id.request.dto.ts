import { z } from 'zod';

/**
 * Validates the route params that address one note.
 * @public
 */
export const NotesIdRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route params that address one note.
 * @public
 */
export type NotesIdRequestDto = z.infer<typeof NotesIdRequestSchema>;
