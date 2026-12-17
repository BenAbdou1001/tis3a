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
    areaId?: string;
    thisWeek?: boolean;
    open?: boolean;
}

export type ITasksWithState = ITasks & { state: TaskState };
