import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import type {
    IPushSubscription,
    IReminderDelivery,
    IReminderDeliveryOutcome,
    IReminderDeliveryPlan,
    IPushSubscriptionInput,
    IReminderSettings,
    IReminderSettingsChange,
} from '@modules/reminders/interfaces/reminders.interface';

export interface IRemindersRepository {
    findSettings(userId: string): Promise<IReminderSettings | null>;
    /** Creates the default row when the user has none; never changes an existing one. */
    insertDefaultSettings(
        userId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<void>;
    /** Changes the given columns of the user's row and returns it. */
    updateSettings(
        userId: string,
        changes: IReminderSettingsChange,
        tx?: IDatabaseTransactionClient,
    ): Promise<IReminderSettings | null>;
    /** One row per endpoint: the user's own endpoint is refreshed and its failures reset; another user's is left alone. */
    upsertSubscription(
        userId: string,
        input: IPushSubscriptionInput,
    ): Promise<void>;
    /** Deletes the user's own subscription only; `false` when there is none. */
    deleteSubscription(userId: string, endpoint: string): Promise<boolean>;
    findSubscriptionsByUserId(userId: string): Promise<IPushSubscription[]>;
    markSubscriptionDelivered(id: string, at: Date): Promise<void>;
    /** Adds one consecutive failure and returns the new count. */
    recordSubscriptionFailure(id: string): Promise<number>;
    deleteSubscriptionById(id: string): Promise<void>;
    /** Job only: a page of the settings with reminders on, by user id after `afterUserId`. */
    findSettingsForPlanJob(
        afterUserId: string | null,
        limit: number,
    ): Promise<IReminderSettings[]>;
    /**
     * Inserts one `scheduled` row per plan; an existing row keeps its status and, while still `scheduled`, takes the
     * new due time. Returns how many rows it inserted.
     */
    upsertDeliveries(
        userId: string,
        plans: IReminderDeliveryPlan[],
    ): Promise<number>;
    /** Deletes the user's `scheduled` rows due after `now`; the next plan run recreates them. */
    deleteFutureScheduledDeliveries(
        userId: string,
        now: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<number>;
    /**
     * Job only: in one statement, takes up to `limit` `scheduled` rows due by `now` (`for update skip locked`, so two
     * runs never take the same row) and marks them `sent` before anything is pushed: a crash can lose a reminder,
     * never send it twice.
     */
    claimDueDeliveries(now: Date, limit: number): Promise<IReminderDelivery[]>;
    /** Job only: records the outcome of a claimed row (`sent`, no channel yet); `false` when it is not claimed. */
    finishClaimedDelivery(
        id: string,
        outcome: IReminderDeliveryOutcome,
    ): Promise<boolean>;
    /** Deletes the user's `scheduled` rows dated before `from` or after `to` (a timezone change moved the dates). */
    deleteScheduledOutside(
        userId: string,
        from: string,
        to: string,
    ): Promise<number>;
    /** The user's rows not skipped and due between `from` and `to`, earliest first. */
    findDueRowsBetween(
        userId: string,
        from: Date,
        to: Date,
    ): Promise<IReminderDelivery[]>;
    /** Every row this module stores for the user, keyed by table name (account export; unbounded by design, one user). */
    findAllForExport(userId: string): Promise<IDatabaseTableRows>;
}
