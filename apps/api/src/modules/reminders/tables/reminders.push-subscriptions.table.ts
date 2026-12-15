import {
    index,
    pgEnum,
    pgTable,
    smallint,
    text,
    timestamp,
    uuid,
} from 'drizzle-orm/pg-core';
import { usersTable } from '@modules/users/tables/users.table';

export const pushKindEnum = pgEnum('push_kind_enum', ['webpush', 'expo']);

export const pushSubscriptionsTable = pgTable(
    'push_subscriptions',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        userId: uuid('user_id')
            .notNull()
            .references(() => usersTable.id, { onDelete: 'cascade' }),
        kind: pushKindEnum('kind').notNull(),
        /** The web push endpoint or the Expo push token. */
        endpoint: text('endpoint').notNull().unique(),
        p256dh: text('p256dh'),
        auth: text('auth'),
        userAgent: text('user_agent'),
        failedCount: smallint('failed_count').notNull().default(0),
        lastSuccessAt: timestamp('last_success_at', { withTimezone: true }),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [index('push_subscriptions_user_id_idx').on(table.userId)],
);
