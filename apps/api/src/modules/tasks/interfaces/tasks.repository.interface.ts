import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import type {
    ITasks,
    ITasksChange,
    ITasksCreate,
    ITasksFilter,
} from '@modules/tasks/interfaces/tasks.interface';

export interface ITasksRepository {
    /** The user's tasks matching every given filter, oldest first. `ids: []` matches nothing. */
    findMany(
        userId: string,
        filter: ITasksFilter,
        tx?: IDatabaseTransactionClient,
    ): Promise<ITasks[]>;
    findOneById(
        userId: string,
        id: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<ITasks | null>;
    create(
        userId: string,
        values: ITasksCreate,
        tx?: IDatabaseTransactionClient,
    ): Promise<ITasks>;
    /** `null` when the task is not the user's. */
    update(
        userId: string,
        id: string,
        changes: ITasksChange,
        tx?: IDatabaseTransactionClient,
    ): Promise<ITasks | null>;
    /** `false` when the task is not the user's. */
    delete(
        userId: string,
        id: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<boolean>;
    /** Every row this module stores for the user, keyed by table name (account export; unbounded by design, one user). */
    findAllForExport(userId: string): Promise<IDatabaseTableRows>;
}
