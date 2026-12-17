import { sql } from 'drizzle-orm';
import {
    boolean,
    check,
    index,
    pgTable,
    text,
    timestamp,
    uuid,
} from 'drizzle-orm/pg-core';
import { subCategoriesTable } from '@modules/areas/tables/areas.sub-categories.table';
import { areasTable } from '@modules/areas/tables/areas.table';
import { usersTable } from '@modules/users/tables/users.table';

export const tasksTable = pgTable(
    'tasks',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        userId: uuid('user_id')
            .notNull()
            .references(() => usersTable.id, { onDelete: 'cascade' }),
        areaId: uuid('area_id')
            .notNull()
            .references(() => areasTable.id, { onDelete: 'cascade' }),
        subCategoryId: uuid('sub_category_id').references(
            () => subCategoriesTable.id,
            { onDelete: 'set null' },
        ),
        title: text('title').notNull(),
        notes: text('notes'),
        thisWeek: boolean('this_week').notNull().default(false),
        isGoal: boolean('is_goal').notNull().default(false),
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
            'tasks_title_length',
            sql`char_length(${table.title}) between 1 and 200`,
        ),
        check(
            'tasks_notes_length',
            sql`${table.notes} is null or char_length(${table.notes}) <= 2000`,
        ),
        index('tasks_user_id_area_id_idx').on(table.userId, table.areaId),
        index('tasks_user_id_this_week_open_idx')
            .on(table.userId, table.thisWeek)
            .where(sql`${table.doneAt} is null`),
    ],
);
