import { z } from 'zod';

/**
 * Shapes a note on the wire (contracts `NoteDto`).
 * @public
 */
export const NotesSchema = z.object({
    id: z.uuid(),
    text: z.string(),
    areaId: z.uuid().nullable(),
    createdAt: z.iso.datetime(),
    doneAt: z.iso.datetime().nullable(),
});

/**
 * Note as it appears on the wire.
 * @public
 */
export type NotesDto = z.infer<typeof NotesSchema>;
