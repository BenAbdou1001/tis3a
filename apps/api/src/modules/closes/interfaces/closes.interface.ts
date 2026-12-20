import type { Block } from '@tis3a/contracts';
import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { IHabitsItem } from '@modules/habits/interfaces/habits.interface';
import type { ITasksWithState } from '@modules/tasks/interfaces/tasks.interface';
import type { dailyClosesTable } from '@modules/closes/tables/closes.daily-closes.table';

export type ICloses = InferSelectModel<typeof dailyClosesTable>;

/** The columns a create sets (the owner is passed apart). */
export type IClosesCreate = Pick<
    InferInsertModel<typeof dailyClosesTable>,
    'localDate' | 'mode' | 'note' | 'locksAt'
>;

/** What GET /v1/closes/preview/:date shows of a day. */
export interface IClosesPreview {
    date: string;
    sessionCount: number;
    minutes: number;
    habits: IHabitsItem[];
    unfinishedTasks: ITasksWithState[];
    cells: (string | null)[];
    tomorrow: {
        block: Block;
        startMinute: number;
        areaId: string | null;
        task: ITasksWithState | null;
    } | null;
    streak: { habitId: string; habitName: string; days: number } | null;
    close: ICloses | null;
}
