import { sql } from 'drizzle-orm';
import {
    check,
    index,
    integer,
    pgTable,
    text,
    timestamp,
    uniqueIndex,
    uuid,
} from 'drizzle-orm/pg-core';
import { areasTable } from '@modules/areas/tables/areas.table';
import { usersTable } from '@modules/users/tables/users.table';

export const subCategoriesTable = pgTable(
    'sub_categories',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        areaId: uuid('area_id')
            .notNull()
            .references(() => areasTable.id, { onDelete: 'cascade' }),
        userId: uuid('user_id')
            .notNull()
            .references(() => usersTable.id, { onDelete: 'cascade' }),
        name: text('name').notNull(),
        position: integer('position').notNull(),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        check(
            'sub_categories_name_length',
            sql`char_length(${table.name}) between 1 and 40`,
        ),
        uniqueIndex('sub_categories_area_id_lower_name_idx').on(
            table.areaId,
            sql`lower(${table.name})`,
        ),
        index('sub_categories_user_id_idx').on(table.userId),
    ],
);
