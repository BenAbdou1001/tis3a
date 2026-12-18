import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { activeTimersTable } from '@modules/sessions/tables/sessions.active-timers.table';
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

export type ISessionsTimer = InferSelectModel<typeof activeTimersTable>;

/** The columns a timer start sets (the owner is passed apart). */
export type ISessionsTimerStart = Pick<
    ISessionsTimer,
    | 'areaId'
    | 'subCategoryId'
    | 'taskId'
    | 'block'
    | 'startedAt'
    | 'targetMinutes'
    | 'oneOff'
>;

/** A stopped timer: the session it saved, or the token to restore it. */
export type ISessionsTimerStop =
    | { discarded: true; restoreToken: string }
    | { discarded: false; session: ISessionsDetail; askFinishTask: boolean };
