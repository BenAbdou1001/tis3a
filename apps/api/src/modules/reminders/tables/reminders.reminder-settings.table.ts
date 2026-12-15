import { sql } from 'drizzle-orm';
import {
    boolean,
    check,
    pgTable,
    smallint,
    timestamp,
    uuid,
} from 'drizzle-orm/pg-core';
import { usersTable } from '@modules/users/tables/users.table';

export const reminderSettingsTable = pgTable(
    'reminder_settings',
    {
        userId: uuid('user_id')
            .primaryKey()
            .references(() => usersTable.id, { onDelete: 'cascade' }),
        enabled: boolean('enabled').notNull().default(false),
        fajr: boolean('fajr').notNull().default(true),
        dhuhr: boolean('dhuhr').notNull().default(true),
        asr: boolean('asr').notNull().default(true),
        maghrib: boolean('maghrib').notNull().default(true),
        isha: boolean('isha').notNull().default(true),
        leadMinutes: smallint('lead_minutes').notNull().default(15),
        mutedUntil: timestamp('muted_until', { withTimezone: true }),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        check(
            'reminder_settings_lead_minutes_check',
            sql`${table.leadMinutes} in (0, 5, 10, 15, 30)`,
        ),
    ],
);
