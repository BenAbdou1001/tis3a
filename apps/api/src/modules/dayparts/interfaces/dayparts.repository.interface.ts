import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import type {
    IDayparts,
    IDaypartsKey,
    IDaypartsSave,
} from '@modules/dayparts/interfaces/dayparts.interface';

export interface IDaypartsRepository {
    /** The blocks the user divided on a day. */
    findByDate(
        userId: string,
        localDate: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<IDayparts[]>;
    /** The blocks the user divided from a day to another, both included. */
    findByRange(
        userId: string,
        from: string,
        to: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<IDayparts[]>;
    /** Creates the row, or replaces only its `parts`: the start and the suggestion stay those of the first save. */
    save(
        values: IDaypartsSave,
        tx?: IDatabaseTransactionClient,
    ): Promise<IDayparts>;
    delete(key: IDaypartsKey, tx?: IDatabaseTransactionClient): Promise<void>;
    /** Deletes all of the user's day divisions. */
    deleteAll(userId: string, tx?: IDatabaseTransactionClient): Promise<void>;
    /** Every row this module stores for the user, keyed by table name (account export; unbounded by design, one user). */
    findAllForExport(userId: string): Promise<IDatabaseTableRows>;
}
