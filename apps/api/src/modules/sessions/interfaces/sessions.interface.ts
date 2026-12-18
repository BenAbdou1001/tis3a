import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { sessionsTable } from '@modules/sessions/tables/sessions.table';

export type ISessions = InferSelectModel<typeof sessionsTable>;

/** The columns a create sets (the owner is passed apart). */
export type ISessionsCreate = Pick<
    InferInsertModel<typeof sessionsTable>,
    | 'areaId'
    | 'subCategoryId'
    | 'taskId'
    | 'startedAt'
    | 'minutes'
    | 'localDate'
    | 'block'
    | 'source'
>;

/** A session with what the list shows next to it. */
export interface ISessionsDetail extends ISessions {
    startMinute: number;
    areaName: string | null;
    subCategoryName: string | null;
    taskTitle: string | null;
}
