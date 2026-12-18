import type { InferSelectModel } from 'drizzle-orm';
import type { Prayer } from '@tis3a/contracts';
import type { reminderDeliveriesTable } from '@modules/reminders/tables/reminders.reminder-deliveries.table';
import type { reminderSettingsTable } from '@modules/reminders/tables/reminders.reminder-settings.table';
import type { pushSubscriptionsTable } from '@modules/reminders/tables/reminders.push-subscriptions.table';

export type IReminderSettings = InferSelectModel<typeof reminderSettingsTable>;

/** What PUT /v1/reminders/settings (and the mute, `mutedUntil`) may change, one column per prayer. */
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
        | 'mutedUntil'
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

export type IReminderDelivery = InferSelectModel<
    typeof reminderDeliveriesTable
>;

/** One reminder the plan job keeps `scheduled`. */
export interface IReminderDeliveryPlan {
    /** The local calendar date `YYYY-MM-DD` of the prayer. */
    localDate: string;
    prayer: Prayer;
    dueAt: Date;
}

/**
 * How the send job closed a due reminder; `reason` says why it was skipped or failed. `scheduled`: the prayer moved
 * later (a new location), so the row waits for its new due time.
 */
export type IReminderDeliveryOutcome =
    | { status: 'sent'; sentAt: Date; channel: string }
    | { status: 'failed' | 'skipped'; reason: string }
    | { status: 'scheduled'; dueAt: Date };

/** The reminder the in-app banner shows: its prayer has not started yet. */
export interface IReminderDue {
    prayer: Prayer;
    /** The prayer's instant. */
    at: Date;
    /** Whole minutes to the prayer, rounded up. */
    minutesTo: number;
}
