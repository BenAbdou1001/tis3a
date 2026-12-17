import {
    date,
    index,
    pgEnum,
    pgTable,
    text,
    timestamp,
    unique,
    uuid,
} from 'drizzle-orm/pg-core';
import { usersTable } from '@modules/users/tables/users.table';

export const prayerEnum = pgEnum('prayer_enum', [
    'fajr',
    'dhuhr',
    'asr',
    'maghrib',
    'isha',
]);
export const deliveryStatusEnum = pgEnum('delivery_status_enum', [
    'scheduled',
    'sent',
    'failed',
    'skipped',
]);

export const reminderDeliveriesTable = pgTable(
    'reminder_deliveries',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        userId: uuid('user_id')
            .notNull()
            .references(() => usersTable.id, { onDelete: 'cascade' }),
        localDate: date('local_date').notNull(),
        prayer: prayerEnum('prayer').notNull(),
        dueAt: timestamp('due_at', { withTimezone: true }).notNull(),
        status: deliveryStatusEnum('status').notNull().default('scheduled'),
        sentAt: timestamp('sent_at', { withTimezone: true }),
        /** The channels that accepted it, comma-separated (`webpush`, `expo`). */
        channel: text('channel'),
        /** Why it was skipped or failed. */
        error: text('error'),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        // the guarantee that a prayer is never reminded twice (FR-57)
        unique('reminder_deliveries_user_date_prayer_unique').on(
            table.userId,
            table.localDate,
            table.prayer,
        ),
        index('reminder_deliveries_status_due_at_idx').on(
            table.status,
            table.dueAt,
        ),
    ],
);
