import { z } from 'zod';
import { NotesTextMaxLength } from '@modules/notes/constants/notes.constant';

/**
 * Validates the body of PUT /v1/notes/update/:id (contracts `NoteUpdateRequest`).
 * @public
 */
export const NotesUpdateRequestSchema = z
    .object({
        text: z.string().trim().min(1).max(NotesTextMaxLength).optional(),
        areaId: z.uuid().nullable().optional(),
        done: z.boolean().optional(),
    })
    .strict();

/**
 * Body of PUT /v1/notes/update/:id.
 * @public
 */
export type NotesUpdateRequestDto = z.infer<typeof NotesUpdateRequestSchema>;
