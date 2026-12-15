import type {
    IPushSubscription,
    IPushSubscriptionInput,
    IReminderSettings,
    IReminderSettingsChange,
} from '@modules/reminders/interfaces/reminders.interface';

export interface IRemindersRepository {
    findSettings(userId: string): Promise<IReminderSettings | null>;
    /** Creates the default row when the user has none; never changes an existing one. */
    insertDefaultSettings(userId: string): Promise<void>;
    /** Changes the given columns of the user's row and returns it. */
    updateSettings(
        userId: string,
        changes: IReminderSettingsChange,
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
}
