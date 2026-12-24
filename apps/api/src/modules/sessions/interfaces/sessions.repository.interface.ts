import type { TimerAction } from '@tis3a/contracts';
import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import type {
    ISessions,
    ISessionsCreate,
    ISessionsTimer,
    ISessionsTimerStart,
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
    /** The user's timer that is not discarded, or `null`; inside `tx` the row stays locked until it ends. */
    findTimer(
        userId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISessionsTimer | null>;
    /** Starts a timer, replacing a discarded one; `null` when one is running. */
    startTimer(
        userId: string,
        values: ISessionsTimerStart,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISessionsTimer | null>;
    /** Pauses the running timer at `at`; `null` when there is none or it is already paused. */
    pauseTimer(
        userId: string,
        at: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISessionsTimer | null>;
    /** Resumes the paused timer at `at`, adding the paused seconds (both instants cut to whole seconds); `null` when none is paused. */
    resumeTimer(
        userId: string,
        at: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISessionsTimer | null>;
    /** Files the timer under another task, or none; `null` when there is no timer. */
    setTimerTask(
        userId: string,
        taskId: string | null,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISessionsTimer | null>;
    /** Hides the timer, restorable with `restoreToken`. */
    discardTimer(
        userId: string,
        at: Date,
        restoreToken: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<void>;
    /** Brings back the timer discarded at or after `since` with `restoreToken`; `null` when there is none. */
    restoreTimer(
        userId: string,
        restoreToken: string,
        since: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<ISessionsTimer | null>;
    deleteTimer(userId: string, tx?: IDatabaseTransactionClient): Promise<void>;
    /** Stores the hashes of a reminder's action tokens on the running timer; `false` when none runs. */
    setActionTokens(
        userId: string,
        hashes: Record<TimerAction, string>,
        expiresAt: Date,
    ): Promise<boolean>;
    /**
     * Clears the action's hash when it matches a running timer's and has not expired, in one statement (so a token
     * works once), and returns the timer's owner; `null` otherwise.
     */
    consumeActionToken(
        action: TimerAction,
        hash: string,
        now: Date,
    ): Promise<string | null>;
    /** Every row this module stores for the user, keyed by table name (account export; unbounded by design, one user). */
    findAllForExport(userId: string): Promise<IDatabaseTableRows>;
}
