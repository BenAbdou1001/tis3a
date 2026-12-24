import { z } from 'zod';
import { NotesTextMaxLength } from '@modules/notes/constants/notes.constant';

/**
 * Validates the body of POST /v1/notes/create (contracts `NoteCreateRequest`).
 * @public
 */
export const NotesCreateRequestSchema = z
    .object({
        text: z.string().trim().min(1).max(NotesTextMaxLength),
        areaId: z.uuid().optional(),
    })
    .strict();

/**
 * Body of POST /v1/notes/create.
 * @public
 */
export type NotesCreateRequestDto = z.infer<typeof NotesCreateRequestSchema>;
