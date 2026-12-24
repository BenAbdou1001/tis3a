import {
    date,
    integer,
    jsonb,
    pgTable,
    primaryKey,
    timestamp,
    uuid,
} from 'drizzle-orm/pg-core';
import type { DayPartDto } from '@tis3a/contracts';
import { areasTable } from '@modules/areas/tables/areas.table';
import {
    blockEnum,
    blockTypeEnum,
} from '@modules/blocks/tables/blocks.block-settings.table';
import { usersTable } from '@modules/users/tables/users.table';

/** What the user chose for a block of one day, beside what was suggested: together they can teach better suggestions. */
export const daypartsTable = pgTable(
    'dayparts',
    {
        userId: uuid('user_id')
            .notNull()
            .references(() => usersTable.id, { onDelete: 'cascade' }),
        localDate: date('local_date').notNull(),
        block: blockEnum('block').notNull(),
        startMinute: integer('start_minute').notNull(),
        parts: jsonb('parts').$type<DayPartDto[]>().notNull(),
        suggestedType: blockTypeEnum('suggested_type').notNull(),
        suggestedAreaId: uuid('suggested_area_id').references(
            () => areasTable.id,
            { onDelete: 'set null' },
        ),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        primaryKey({ columns: [table.userId, table.localDate, table.block] }),
    ],
);
