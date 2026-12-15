import type { InferSelectModel } from 'drizzle-orm';
import type { reminderSettingsTable } from '@modules/reminders/tables/reminders.reminder-settings.table';
import type { pushSubscriptionsTable } from '@modules/reminders/tables/reminders.push-subscriptions.table';

export type IReminderSettings = InferSelectModel<typeof reminderSettingsTable>;

/** What PUT /v1/reminders/settings may change, one column per prayer. */
export type IReminderSettingsChange = Partial<
    Pick<
        IReminderSettings,
        | 'enabled'
        | 'fajr'
        | 'dhuhr'
        | 'asr'
        | 'maghrib'
        | 'isha'
        | 'leadMinutes'
    >
>;

export type IPushSubscription = InferSelectModel<typeof pushSubscriptionsTable>;

/** A device to store: `endpoint` is the web push endpoint or the Expo token. */
export interface IPushSubscriptionInput {
    kind: 'webpush' | 'expo';
    endpoint: string;
    p256dh: string | null;
    auth: string | null;
    userAgent: string | null;
}
