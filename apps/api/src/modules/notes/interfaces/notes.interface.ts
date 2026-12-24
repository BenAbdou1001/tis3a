import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { notesTable } from '@modules/notes/tables/notes.table';

export type INotes = InferSelectModel<typeof notesTable>;

/** The columns a create sets (the owner is passed apart). */
export type INotesCreate = Pick<
    InferInsertModel<typeof notesTable>,
    'text' | 'areaId'
>;
export type INotesChange = Partial<Pick<INotes, 'text' | 'areaId' | 'doneAt'>>;
