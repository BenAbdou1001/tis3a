import { sql } from 'drizzle-orm';
import {
    check,
    date,
    index,
    integer,
    pgTable,
    smallint,
    text,
    timestamp,
    uuid,
} from 'drizzle-orm/pg-core';
import { swatchEnum } from '@modules/areas/tables/areas.table';
import { blockEnum } from '@modules/blocks/tables/blocks.block-settings.table';
import { usersTable } from '@modules/users/tables/users.table';

export const habitsTable = pgTable(
    'habits',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        userId: uuid('user_id')
            .notNull()
            .references(() => usersTable.id, { onDelete: 'cascade' }),
        name: text('name').notNull(),
        swatch: swatchEnum('swatch').notNull(),
        block: blockEnum('block').notNull(),
        minutes: smallint('minutes').notNull(),
        position: integer('position').notNull(),
        /** Its first day: the day it was added, or the next one when its time had passed. Null in older rows: that day. */
        startsOn: date('starts_on'),
        archivedAt: timestamp('archived_at', { withTimezone: true }),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        check(
            'habits_name_length',
            sql`char_length(${table.name}) between 1 and 40`,
        ),
        check('habits_minutes', sql`${table.minutes} in (30, 60, 90)`),
        index('habits_user_id_idx').on(table.userId),
    ],
);
