import type { TaskState } from '@tis3a/contracts';
import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { tasksTable } from '@modules/tasks/tables/tasks.table';

export type ITasks = InferSelectModel<typeof tasksTable>;

/** The columns a create sets (the owner is passed apart). */
export type ITasksCreate = Pick<
    InferInsertModel<typeof tasksTable>,
    'title' | 'notes' | 'areaId' | 'subCategoryId' | 'thisWeek' | 'isGoal'
>;
export type ITasksChange = Partial<
    Pick<
        ITasks,
        | 'title'
        | 'notes'
        | 'areaId'
        | 'subCategoryId'
        | 'thisWeek'
        | 'isGoal'
        | 'doneAt'
    >
>;

export interface ITasksFilter {
    ids?: string[];
    areaId?: string;
    thisWeek?: boolean;
    open?: boolean;
    /** Open tasks, plus tasks done from `[0]` (included) to `[1]` (excluded). */
    openOrDoneBetween?: [Date, Date];
}

export type ITasksWithState = ITasks & { state: TaskState };

/** The points of each area in the user's current week plan (missing area = 0), or `undefined` without a plan. */
export type ITasksAreaPointsLookup = (
    userId: string,
) => Promise<ReadonlyMap<string, number> | undefined>;

/** Non-deleted sessions per task id (registered by the sessions module); a task left out has none. */
export type ITasksSessionCountsLookup = (
    userId: string,
    taskIds: string[],
) => Promise<ReadonlyMap<string, number>>;
