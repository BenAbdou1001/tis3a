import { sql } from 'drizzle-orm';
import {
    check,
    index,
    pgTable,
    text,
    timestamp,
    uuid,
} from 'drizzle-orm/pg-core';
import { areasTable } from '@modules/areas/tables/areas.table';
import { usersTable } from '@modules/users/tables/users.table';

export const notesTable = pgTable(
    'notes',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        userId: uuid('user_id')
            .notNull()
            .references(() => usersTable.id, { onDelete: 'cascade' }),
        areaId: uuid('area_id').references(() => areasTable.id, {
            onDelete: 'set null',
        }),
        text: text('text').notNull(),
        doneAt: timestamp('done_at', { withTimezone: true }),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        check(
            'notes_text_length',
            sql`char_length(${table.text}) between 1 and 200`,
        ),
        index('notes_user_id_created_at_open_idx')
            .on(table.userId, table.createdAt)
            .where(sql`${table.doneAt} is null`),
    ],
);
