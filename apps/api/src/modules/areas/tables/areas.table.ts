import { sql } from 'drizzle-orm';
import {
    check,
    integer,
    pgEnum,
    pgTable,
    text,
    timestamp,
    uniqueIndex,
    uuid,
} from 'drizzle-orm/pg-core';
import { usersTable } from '@modules/users/tables/users.table';

export const swatchEnum = pgEnum('swatch_enum', [
    'violet',
    'slate',
    'ochre',
    'rose',
    'forest',
    'teal',
    'brick',
    'khaki',
]);

export const areasTable = pgTable(
    'areas',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        userId: uuid('user_id')
            .notNull()
            .references(() => usersTable.id, { onDelete: 'cascade' }),
        name: text('name').notNull(),
        swatch: swatchEnum('swatch').notNull(),
        position: integer('position').notNull(),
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
            'areas_name_length',
            sql`char_length(${table.name}) between 1 and 40`,
        ),
        uniqueIndex('areas_user_id_lower_name_active_idx')
            .on(table.userId, sql`lower(${table.name})`)
            .where(sql`${table.archivedAt} is null`),
    ],
);
