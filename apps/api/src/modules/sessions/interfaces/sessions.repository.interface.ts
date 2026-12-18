import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type {
    ISessions,
    ISessionsCreate,
} from '@modules/sessions/interfaces/sessions.interface';

export interface ISessionsRepository {
    /** Serialises the user's session writes until `tx` ends, so two overlapping sessions cannot both pass the check. */
    lockUser(userId: string, tx: IDatabaseTransactionClient): Promise<void>;
    /** A non-deleted session of the user sharing a minute with `[startedAt, endsAt)`, or `null`. */
    findOverlap(
        userId: string,
        startedAt: Date,
        endsAt: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISessions | null>;
    /** Non-deleted sessions with a local date from `from` to `to`, oldest first. */
    findByDates(
        userId: string,
        from: string,
        to: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISessions[]>;
    /** A session deleted at or after `since`, or `null`. */
    findOneDeleted(
        userId: string,
        id: string,
        since: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISessions | null>;
    /** Non-deleted sessions per task id; tasks without one are left out. */
    countByTask(
        userId: string,
        taskIds: string[],
        tx?: IDatabaseTransactionClient,
    ): Promise<Map<string, number>>;
    create(
        userId: string,
        values: ISessionsCreate,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISessions>;
    /** `false` when the user has no such non-deleted session. */
    softDelete(
        userId: string,
        id: string,
        at: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<boolean>;
    /** `null` when the user has no such deleted session (left, or purged meanwhile). */
    restore(
        userId: string,
        id: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISessions | null>;
    /** Removes, for every user, sessions deleted before `before`; returns how many. */
    purgeDeleted(before: Date): Promise<number>;
}
