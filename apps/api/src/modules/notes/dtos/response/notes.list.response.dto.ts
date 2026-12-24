import { z } from 'zod';
import { NotesSchema } from '@modules/notes/dtos/notes.dto';

/**
 * Shapes the open notes, newest first (contracts `NoteDto[]`).
 * @public
 */
export const NotesListResponseSchema = z.array(NotesSchema);

/**
 * The open notes of the signed-in user.
 * @public
 */
export type NotesListResponseDto = z.infer<typeof NotesListResponseSchema>;
