import { sql } from 'drizzle-orm';
import {
    check,
    date,
    pgEnum,
    pgTable,
    text,
    timestamp,
    uniqueIndex,
    uuid,
} from 'drizzle-orm/pg-core';
import { CLOSE_MODES } from '@tis3a/contracts';
import { usersTable } from '@modules/users/tables/users.table';

export const closeModeEnum = pgEnum('close_mode_enum', CLOSE_MODES);

/** One close per user and local day that is not undone (TR-05); undo sets `undone_at`. */
export const dailyClosesTable = pgTable(
    'daily_closes',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        userId: uuid('user_id')
            .notNull()
            .references(() => usersTable.id, { onDelete: 'cascade' }),
        localDate: date('local_date').notNull(),
        mode: closeModeEnum('mode').notNull(),
        note: text('note'),
        closedAt: timestamp('closed_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        locksAt: timestamp('locks_at', { withTimezone: true }).notNull(),
        undoneAt: timestamp('undone_at', { withTimezone: true }),
    },
    table => [
        check(
            'daily_closes_note_length',
            sql`char_length(${table.note}) <= 280`,
        ),
        uniqueIndex('daily_closes_user_id_local_date_open_idx')
            .on(table.userId, table.localDate)
            .where(sql`${table.undoneAt} is null`),
    ],
);
