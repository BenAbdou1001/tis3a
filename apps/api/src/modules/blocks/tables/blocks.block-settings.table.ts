import {
    pgEnum,
    pgTable,
    primaryKey,
    timestamp,
    uuid,
} from 'drizzle-orm/pg-core';
import { usersTable } from '@modules/users/tables/users.table';

export const blockEnum = pgEnum('block_enum', [
    'before_fajr',
    'after_fajr',
    'before_dhuhr',
    'after_dhuhr',
    'before_asr',
    'after_asr',
    'before_maghrib',
    'after_maghrib',
    'before_isha',
    'after_isha',
]);
export const blockTypeEnum = pgEnum('block_type_enum', ['focus', 'rest']);

export const blockSettingsTable = pgTable(
    'block_settings',
    {
        userId: uuid('user_id')
            .notNull()
            .references(() => usersTable.id, { onDelete: 'cascade' }),
        block: blockEnum('block').notNull(),
        type: blockTypeEnum('type').notNull(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [primaryKey({ columns: [table.userId, table.block] })],
);
