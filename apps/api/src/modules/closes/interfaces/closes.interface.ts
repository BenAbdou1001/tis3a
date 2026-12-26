import type { Block, Prayer } from '@tis3a/contracts';
import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { IDay } from '@modules/days/interfaces/days.interface';
import type { IHabitsItem } from '@modules/habits/interfaces/habits.interface';
import type { ISessionsDetail } from '@modules/sessions/interfaces/sessions.interface';
import type { ITasksWithState } from '@modules/tasks/interfaces/tasks.interface';
import type { dailyClosesTable } from '@modules/closes/tables/closes.daily-closes.table';
import type { shareImagesTable } from '@modules/closes/tables/closes.share-images.table';

export type ICloses = InferSelectModel<typeof dailyClosesTable>;

/** The columns a create sets (the owner is passed apart). */
export type IClosesCreate = Pick<
    InferInsertModel<typeof dailyClosesTable>,
    'localDate' | 'mode' | 'note' | 'locksAt'
>;

/** What GET /v1/closes/preview/:date shows of a day. */
export interface IClosesPreview {
    day: IDay;
    sessions: Pick<ISessionsDetail, 'areaId' | 'startMinute' | 'minutes'>[];
    sessionCount: number;
    minutes: number;
    habits: IHabitsItem[];
    unfinishedTasks: ITasksWithState[];
    tomorrow: {
        block: Block;
        startMinute: number;
        areaId: string | null;
        task: ITasksWithState | null;
    } | null;
    streak: { habitId: string; habitName: string; days: number } | null;
    close: ICloses | null;
}

export type IClosesShareImage = InferSelectModel<typeof shareImagesTable>;
/** What an image is of: a closed day, or a week from its first to its last day. */
export type IClosesShareSubject =
    { closeId: string } | { weekStart: string; weekEnd: string };
/** A queued image without its PNG bytes. */
export type IClosesShareImageRow = Omit<IClosesShareImage, 'png'>;

/** The prayer after which most of the focus was, and how much. */
export interface IClosesBest {
    prayer: Prayer;
    minutes: number;
}

/** What POST /v1/closes/share/:id answers. */
export type IClosesShare =
    { status: 'ready'; url: string; expiresAt: Date } | { status: 'pending' };

/** What GET /v1/share/:token.png needs of the Express response. */
export interface IClosesImageWriter {
    setHeader(name: string, value: string): void;
    send(body: Buffer): void;
}
