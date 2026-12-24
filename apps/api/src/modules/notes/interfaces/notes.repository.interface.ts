import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import type {
    INotes,
    INotesChange,
    INotesCreate,
} from '@modules/notes/interfaces/notes.interface';

export interface INotesRepository {
    /** The user's open notes, newest first, at most `limit`. */
    findOpen(
        userId: string,
        limit: number,
        tx?: IDatabaseTransactionClient,
    ): Promise<INotes[]>;
    /** Inside `tx` the row stays locked until it ends. */
    findOneById(
        userId: string,
        id: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<INotes | null>;
    create(
        userId: string,
        values: INotesCreate,
        tx?: IDatabaseTransactionClient,
    ): Promise<INotes>;
    /** `null` when the note is not the user's. */
    update(
        userId: string,
        id: string,
        changes: INotesChange,
        tx?: IDatabaseTransactionClient,
    ): Promise<INotes | null>;
    /** `false` when the note is not the user's. */
    delete(
        userId: string,
        id: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<boolean>;
    /** Deletes all of the user's notes. */
    deleteAll(userId: string, tx?: IDatabaseTransactionClient): Promise<void>;
    /** Every row this module stores for the user, keyed by table name (account export; unbounded by design, one user). */
    findAllForExport(userId: string): Promise<IDatabaseTableRows>;
}
